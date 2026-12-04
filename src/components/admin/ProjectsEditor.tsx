import type { FunctionComponent } from 'react';
import { LANGUAGES } from '../../github/content';
import type { Language, ProjectLocale, ProjectText } from '../../github/content';
import type { Project } from '../../data/projects';
import { moveItem } from './helpers';
import { ChipPicker, ItemActions, TextField } from './fields';

interface ProjectsEditorProps {
    projects: Project[];
    locales: Record<Language, ProjectLocale>;
    technologies: string[];
    tags: string[];
    onChange: (projects: Project[]) => void;
    onLocalesChange: (locales: Record<Language, ProjectLocale>) => void;
}

const LABELS: Record<Language, string> = { en: 'English', fr: 'Français', de: 'Deutsch' };

const ProjectsEditor: FunctionComponent<ProjectsEditorProps> = ({
    projects,
    locales,
    technologies,
    tags,
    onChange,
    onLocalesChange,
}) => {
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

        const nextLocales = {} as Record<Language, ProjectLocale>;
        for (const language of LANGUAGES) {
            nextLocales[language] = { ...locales[language], [title]: { name: 'New project', description: '' } };
        }
        onLocalesChange(nextLocales);
    };

    return (
        <div>
            <p className="admin-hint">
                The title is the key used to link translations — renaming it moves the text in all three languages with it. Names and
                descriptions are per language; the site shows the language the visitor picked.
            </p>

            {projects.map((project, index) => (
                <article className="admin-item" key={`${project.title}-${index}`}>
                    <div className="admin-item__head">
                        <span className="admin-item__title">{project.title || '(untitled project)'}</span>
                        <ItemActions
                            onMoveUp={index > 0 ? () => onChange(moveItem(projects, index, -1)) : undefined}
                            onMoveDown={index < projects.length - 1 ? () => onChange(moveItem(projects, index, 1)) : undefined}
                            onRemove={() => remove(index)}
                            removeLabel={`Remove ${project.title}`}
                        />
                    </div>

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
                </article>
            ))}

            <button type="button" className="btn" onClick={add}>
                Add project
            </button>
        </div>
    );
};

export default ProjectsEditor;
