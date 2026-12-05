import { useEffect, useRef, useState } from 'react';
import type { FunctionComponent } from 'react';
import { LANGUAGES } from '../../github/content';
import type { Language, ProjectLocale, ProjectText } from '../../github/content';
import type { Project } from '../../data/projects';
import { fetchRepoDetails, parseRepoUrl } from '../../data/repository';
import type { RepoDetails } from '../../data/repository';
import { moveItem, uniqueKey } from './helpers';
import { ChipPicker, ItemActions, TextField } from './fields';
import Collapsible from './Collapsible';
import ImagePicker from './ImagePicker';

interface ProjectsEditorProps {
    projects: Project[];
    locales: Record<Language, ProjectLocale>;
    technologies: string[];
    tags: string[];
    onChange: (projects: Project[]) => void;
    onLocalesChange: (locales: Record<Language, ProjectLocale>) => void;
    /** Commits a picture and answers its path relative to the site root. */
    onUploadImage?: (file: File) => Promise<string>;
}

const LABELS: Record<Language, string> = { en: 'English', fr: 'Français', de: 'Deutsch' };

/** "Next.js" and "next-js" are the same technology: topics write them both ways. Separators go, but "C"/"C#"/"C++" stay apart. */
const normalise = (value: string) => value.toLowerCase().replace(/[\s\-_.]/g, '');

/** The repository's language and topics, kept only when they name a technology the site already has. */
const suggestTechnologies = (known: string[], details: RepoDetails | null): string[] => {
    const named = new Set(
        [details?.language, ...(details?.topics ?? [])]
            .filter((candidate): candidate is string => Boolean(candidate))
            .map(normalise)
    );

    return known.filter((name) => named.has(normalise(name)));
};

const ProjectsEditor: FunctionComponent<ProjectsEditorProps> = ({
    projects,
    locales,
    technologies,
    tags,
    onChange,
    onLocalesChange,
    onUploadImage,
}) => {
    const [repoUrl, setRepoUrl] = useState('');
    const [reading, setReading] = useState(false);
    const [fresh, setFresh] = useState<number | null>(null);
    const [note, setNote] = useState<{ tone: 'ok' | 'error'; text: string } | null>(null);

    // An upload answers seconds later: the path lands in the project as it is *then*.
    const latest = useRef(projects);
    useEffect(() => {
        latest.current = projects;
    }, [projects]);

    const setImage = (index: number, value: string) => {
        onChange(latest.current.map((project, position) => (position === index ? { ...project, image: value } : project)));
    };

    const update = (index: number, patch: Partial<Project>) => {
        onChange(projects.map((project, position) => (position === index ? { ...project, ...patch } : project)));
    };

    const setText = (language: Language, title: string, field: keyof ProjectText, value: string) => {
        const entries = locales[language];
        const current = entries[title] ?? { name: '', description: '' };
        onLocalesChange({ ...locales, [language]: { ...entries, [title]: { ...current, [field]: value } } });
    };

    const rename = (index: number, nextTitle: string) => {
        const previous = projects[index].title;
        update(index, { title: nextTitle });

        if (!nextTitle || nextTitle === previous) return;

        const nextLocales = {} as Record<Language, ProjectLocale>;
        for (const language of LANGUAGES) {
            const entries = { ...locales[language] };
            const text = entries[previous];
            delete entries[previous];
            if (text) entries[nextTitle] = text;
            nextLocales[language] = entries;
        }
        onLocalesChange(nextLocales);
    };

    const remove = (index: number) => {
        const { title } = projects[index];
        onChange(projects.filter((_, position) => position !== index));

        const nextLocales = {} as Record<Language, ProjectLocale>;
        for (const language of LANGUAGES) {
            const entries = { ...locales[language] };
            delete entries[title];
            nextLocales[language] = entries;
        }
        onLocalesChange(nextLocales);
    };

    const add = () => {
        let title = 'new-project';
        let suffix = 2;
        const existing = new Set(projects.map((project) => project.title));
        while (existing.has(title)) {
            title = `new-project-${suffix}`;
            suffix += 1;
        }

        onChange([...projects, { title, description: '', technologies: [], repo: '', tags: [], demo: '' }]);
        setFresh(projects.length);

        const nextLocales = {} as Record<Language, ProjectLocale>;
        for (const language of LANGUAGES) {
            nextLocales[language] = { ...locales[language], [title]: { name: 'New project', description: '' } };
        }
        onLocalesChange(nextLocales);
    };

    /** Reads the public repository and fills a new project with what it finds; nothing is removed or overwritten. */
    const addFromRepository = async () => {
        const parsed = parseRepoUrl(repoUrl);
        if (!parsed) {
            setNote({ tone: 'error', text: 'Not a repository URL. Paste a link such as https://github.com/owner/repo.' });
            return;
        }

        setReading(true);
        setNote(null);

        try {
            const details = await fetchRepoDetails(parsed);
            const title = uniqueKey(
                parsed.name.toLowerCase(),
                projects.map((project) => project.title)
            );
            const description = details?.description ?? '';

            onChange([
                ...projects,
                {
                    title,
                    description,
                    technologies: suggestTechnologies(technologies, details),
                    repo: parsed.url,
                    tags: [],
                    demo: details?.homepage ?? '',
                },
            ]);
            // Only English: the repository speaks one language, and the site falls back to the
            // project's own description until French and German are written.
            onLocalesChange({ ...locales, en: { ...locales.en, [title]: { name: parsed.name, description } } });
            setFresh(projects.length);

            setNote(
                details
                    ? { tone: 'ok', text: `Added “${title}” from ${parsed.domain}.` }
                    : {
                          tone: 'error',
                          text: `Added “${title}” — ${parsed.domain} gave no details (private repository or rate limit), so only the URL was filled in.`,
                      }
            );
            setRepoUrl('');
        } finally {
            setReading(false);
        }
    };

    return (
        <div>
            <p className="admin-hint">
                The title is the key used to link translations — renaming it moves the text in all three languages with it. Names and
                descriptions are per language; the site shows the language the visitor picked.
            </p>

            {projects.map((project, index) => (
                <Collapsible
                    key={index}
                    title={project.title || '(untitled project)'}
                    defaultOpen={fresh === index}
                    actions={
                        <ItemActions
                            onMoveUp={index > 0 ? () => onChange(moveItem(projects, index, -1)) : undefined}
                            onMoveDown={index < projects.length - 1 ? () => onChange(moveItem(projects, index, 1)) : undefined}
                            onRemove={() => remove(index)}
                            removeLabel={`Remove ${project.title}`}
                        />
                    }
                >

                    <div className="admin-grid admin-grid--2">
                        <TextField
                            label="Title (key)"
                            value={project.title}
                            onChange={(value) => rename(index, value)}
                            hint="Used in the URL of translations, so keep it short."
                        />
                        <TextField
                            label="Repository URL"
                            value={project.repo}
                            onChange={(value) => update(index, { repo: value })}
                            placeholder="https://github.com/…"
                            type="url"
                        />
                        <TextField
                            label="Demo URL (optional)"
                            value={project.demo ?? ''}
                            onChange={(value) => update(index, { demo: value })}
                            placeholder="https://…"
                            type="url"
                        />
                    </div>

                    <ImagePicker
                        label="Cover picture (optional)"
                        value={project.image ?? ''}
                        onChange={(value) => setImage(index, value)}
                        onUpload={onUploadImage}
                        hint="Shown on the card on the home page. An upload is committed to public/images/projects/ straight away."
                    />

                    <div className="admin-grid admin-grid--2">
                        <ChipPicker
                            label="Technologies"
                            options={technologies}
                            selected={project.technologies}
                            onChange={(selected) => update(index, { technologies: selected })}
                        />
                        <ChipPicker
                            label="Tags"
                            options={tags}
                            selected={project.tags}
                            onChange={(selected) => update(index, { tags: selected })}
                        />
                    </div>

                    {LANGUAGES.map((language) => {
                        const text = locales[language][project.title];
                        return (
                            <div className="admin-lang" key={language}>
                                <p className="admin-lang__label">{LABELS[language]}</p>
                                <div className="admin-grid admin-grid--2">
                                    <TextField
                                        label="Name"
                                        value={text?.name ?? ''}
                                        onChange={(value) => setText(language, project.title, 'name', value)}
                                    />
                                    <TextField
                                        label="Description"
                                        value={text?.description ?? ''}
                                        onChange={(value) => setText(language, project.title, 'description', value)}
                                        multiline
                                    />
                                </div>
                            </div>
                        );
                    })}
                </Collapsible>
            ))}

            <form
                className="admin-suggest"
                onSubmit={(event) => {
                    event.preventDefault();
                    void addFromRepository();
                }}
            >
                <div className="admin-suggest__row">
                    <TextField
                        label="Add from a repository"
                        value={repoUrl}
                        onChange={setRepoUrl}
                        placeholder="https://github.com/owner/repo"
                    />
                    <button type="submit" className="admin-btn-sm" disabled={reading || repoUrl.trim() === ''}>
                        {reading ? 'Reading…' : 'Add from repository'}
                    </button>
                </div>
                <p className="admin-hint">
                    Reads the public description, language, topics and website, then fills the project in. Everything stays editable.
                </p>
                {note && (
                    <p className={`admin-status admin-status--${note.tone}`} role="status">
                        {note.text}
                    </p>
                )}
            </form>

            <button type="button" className="btn" onClick={add}>
                Add project
            </button>
        </div>
    );
};

export default ProjectsEditor;
