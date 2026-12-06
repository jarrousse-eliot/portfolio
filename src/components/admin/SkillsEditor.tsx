import { useEffect, useState } from 'react';
import type { FunctionComponent } from 'react';
import { LANGUAGES } from '../../github/content';
import type { CopyTree, Language } from '../../github/content';
import type { Tag, TagFile } from '../../data/projects';
import { uniqueKey } from './helpers';
import { ItemActions, TextField } from './fields';
import Collapsible from './Collapsible';
import { deleteLeaf, missingLanguages, readLeaf, writeLeaf } from './copyTree';
import { LANG_LABELS } from './translationStatus';
import { LanguageTabs, MissingLanguages } from './translations';

type Group = 'technologies' | 'tags';

const GROUPS: { id: Group; title: string; description: string }[] = [
    {
        id: 'technologies',
        title: 'Technologies',
        description: 'Shown in the “Technologies” group on the home page and used as project technologies.',
    },
    {
        id: 'tags',
        title: 'Skills & other tags',
        description: 'Hard skills, soft skills, languages, project types — shown in the “Soft skills” group when they have mastery.',
    },
];

const TYPES: { value: string; label: string }[] = [
    { value: 'hard-skill', label: 'Hard skill' },
    { value: 'soft-skill', label: 'Soft skill' },
    { value: 'prog-language', label: 'Programming language' },
    { value: 'framework', label: 'Framework' },
    { value: 'application', label: 'Application' },
    { value: 'language', label: 'Spoken language' },
    { value: 'method', label: 'Method' },
    { value: 'ptype', label: 'Project type' },
];

interface KeyFieldProps {
    value: string;
    /** Answers false when the rename was refused (empty or already taken), so the field goes back. */
    onCommit: (next: string) => boolean;
}

/**
 * The key is the dictionary key of the entry, so renaming it on every keystroke rebuilt the entry
 * under a new React key and stole the focus. The field keeps its own draft and commits on blur or
 * Enter instead.
 */
const KeyField: FunctionComponent<KeyFieldProps> = ({ value, onCommit }) => {
    const [draft, setDraft] = useState(value);

    useEffect(() => {
        setDraft(value);
    }, [value]);

    const commit = () => {
        const next = draft.trim();

        if (!next || next === value) {
            setDraft(value);
            return;
        }

        if (!onCommit(next)) setDraft(value);
    };

    return (
        <label className="admin-field">
            <span>Key</span>
            <input
                type="text"
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                onBlur={commit}
                onKeyDown={(event) => {
                    if (event.key !== 'Enter') return;
                    event.preventDefault();
                    commit();
                }}
            />
            <span className="admin-hint">What projects and formations refer to. Saved when you leave the field.</span>
        </label>
    );
};

interface SkillsEditorProps {
    tags: TagFile;
    /** `src/locales/<language>/tags.json`: the word shown for a skill, its type and its category. */
    tagLabels: Record<Language, CopyTree>;
    onChange: (tags: TagFile) => void;
    onTagLabelsChange: (tagLabels: Record<Language, CopyTree>) => void;
}

const SkillsEditor: FunctionComponent<SkillsEditorProps> = ({ tags, tagLabels, onChange, onTagLabelsChange }) => {
    const [fresh, setFresh] = useState<string | null>(null);
    /* Which language tab each entry shows; English until another one is picked. */
    const [language, setLanguage] = useState<Record<string, Language>>({});
    const [vocabularyLanguage, setVocabularyLanguage] = useState<Language>('en');

    const categories = [
        ...new Set(
            [
                ...Object.values(tags.tags).map((tag) => tag.category),
                ...Object.values(tags.technologies).map((tag) => tag.category),
                ...Object.keys(tagLabels.en)
                    .filter((key) => key.startsWith('category.'))
                    .map((key) => key.slice('category.'.length)),
            ].filter((category): category is string => Boolean(category))
        ),
    ];

    /* The words shared by every skill: its type and its category. */
    const vocabularyPaths = [
        ...TYPES.map((type) => `type.${type.value}`),
        ...categories.map((category) => `category.${category}`),
    ];
    const vocabularyMissing = missingLanguages(tagLabels, vocabularyPaths);

    /** The English word behind an empty one; a skill that has none yet falls back to its key. */
    const englishOf = (path: string) => readLeaf(tagLabels.en, path) || path.split('.').pop() || path;

    /** Clearing a translation removes the key, so the site shows the English word instead of nothing. */
    const setLabel = (path: string, target: Language, value: string) => {
        const tree = tagLabels[target];
        const next = value.trim() === '' && target !== 'en' ? deleteLeaf(tree, path) : writeLeaf(tree, path, value);
        onTagLabelsChange({ ...tagLabels, [target]: next });
    };

    const labelField = (path: string, target: Language) => (
        <TextField
            key={`${path}-${target}`}
            label={`Label (${LANG_LABELS[target]})`}
            value={readLeaf(tagLabels[target], path) ?? ''}
            onChange={(value) => setLabel(path, target, value)}
            placeholder={englishOf(path)}
            hint={`Saved in src/locales/${target}/tags.json`}
        />
    );

    const updateEntry = (group: Group, key: string, patch: Partial<Tag>) => {
        onChange({ ...tags, [group]: { ...tags[group], [key]: { ...tags[group][key], ...patch } } });
    };

    const renameEntry = (group: Group, previous: string, next: string): boolean => {
        if (!next || next === previous || tags[group][next]) return false;

        const rebuilt: Record<string, Tag> = {};
        for (const [key, tag] of Object.entries(tags[group])) rebuilt[key === previous ? next : key] = tag;
        onChange({ ...tags, [group]: rebuilt });
        return true;
    };

    const removeEntry = (group: Group, key: string) => {
        const entries = { ...tags[group] };
        delete entries[key];
        onChange({ ...tags, [group]: entries });
    };

    const addEntry = (group: Group) => {
        const key = uniqueKey(group === 'tags' ? 'new-skill' : 'new-technology', Object.keys(tags[group]));
        onChange({
            ...tags,
            [group]: {
                ...tags[group],
                [key]: { name: key, type: group === 'tags' ? 'hard-skill' : 'prog-language', mastery: 5 },
            },
        });
        setFresh(`${group}:${key}`);
    };

    return (
        <div>
            <p className="admin-hint">
                Each skill carries its own language tabs: the word shown on the site sits on one tab per language, and a yellow
                triangle marks a language still missing it. Key, type and mastery are the same in every language.
            </p>

            {GROUPS.map((group) => (
                <section className="admin-card" key={group.id}>
                    <h2 className="admin-card__title">{group.title}</h2>
                    <p className="admin-hint">{group.description}</p>

                    {Object.entries(tags[group.id]).map(([key, tag], index) => {
                        const id = `${group.id}:${key}`;
                        const active = language[id] ?? 'en';
                        const missing = LANGUAGES.filter((code) => !(readLeaf(tagLabels[code], key) ?? '').trim());

                        return (
                            <Collapsible
                                key={`${group.id}-${index}`}
                                title={tag.name || key}
                                badge={missing.length > 0 ? <MissingLanguages missing={missing} /> : undefined}
                                badgeTone="warning"
                                defaultOpen={fresh === id}
                                actions={
                                    <ItemActions onRemove={() => removeEntry(group.id, key)} removeLabel={`Remove ${key}`} />
                                }
                            >
                                <div className="admin-grid admin-grid--2">
                                    <KeyField value={key} onCommit={(next) => renameEntry(group.id, key, next)} />
                                    <TextField
                                        label="Displayed name"
                                        value={tag.name}
                                        onChange={(value) => updateEntry(group.id, key, { name: value })}
                                        hint="The base name, used when a language has no label of its own."
                                    />
                                    <label className="admin-field">
                                        <span>Type</span>
                                        <select
                                            value={tag.type}
                                            onChange={(event) => updateEntry(group.id, key, { type: event.target.value })}
                                        >
                                            {TYPES.map((type) => (
                                                <option key={type.value} value={type.value}>
                                                    {type.label}
                                                </option>
                                            ))}
                                        </select>
                                    </label>
                                    <TextField
                                        label="Mastery (0–10)"
                                        value={tag.mastery === undefined ? '' : String(tag.mastery)}
                                        onChange={(event) => {
                                            const next = event.trim();
                                            updateEntry(group.id, key, { mastery: next === '' ? undefined : Number(next) });
                                        }}
                                        type="number"
                                        min={0}
                                        max={10}
                                        hint="Leave empty to keep it off the skills list."
                                    />
                                    <TextField
                                        label="Category (optional)"
                                        value={tag.category ?? ''}
                                        onChange={(value) => updateEntry(group.id, key, { category: value === '' ? undefined : value })}
                                        hint="Shown as {category} in the tag popover; its wording is set at the bottom of this tab."
                                    />
                                </div>

                                <LanguageTabs
                                    label={tag.name || key}
                                    active={active}
                                    missing={missing}
                                    onChange={(next) => setLanguage({ ...language, [id]: next })}
                                />

                                {labelField(key, active)}
                            </Collapsible>
                        );
                    })}

                    <button type="button" className="btn" onClick={() => addEntry(group.id)}>
                        Add {group.id === 'tags' ? 'skill' : 'technology'}
                    </button>
                </section>
            ))}

            <section className="admin-card">
                <h2 className="admin-card__title">Type and category labels</h2>
                <p className="admin-hint">The words shown in the tag popover, shared by every skill.</p>

                <LanguageTabs
                    label="Type and category labels"
                    active={vocabularyLanguage}
                    missing={vocabularyMissing}
                    onChange={setVocabularyLanguage}
                />

                <div className="admin-grid admin-grid--2">
                    {vocabularyPaths.map((path) => labelField(path, vocabularyLanguage))}
                </div>
            </section>
        </div>
    );
};

export default SkillsEditor;
