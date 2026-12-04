import type { FunctionComponent } from 'react';
import type { Tag, TagFile } from '../../data/projects';
import { uniqueKey } from './helpers';
import { ItemActions, TextField } from './fields';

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

interface SkillsEditorProps {
    tags: TagFile;
    onChange: (tags: TagFile) => void;
}

const SkillsEditor: FunctionComponent<SkillsEditorProps> = ({ tags, onChange }) => {
    const updateEntry = (group: Group, key: string, patch: Partial<Tag>) => {
        onChange({ ...tags, [group]: { ...tags[group], [key]: { ...tags[group][key], ...patch } } });
    };

    const renameEntry = (group: Group, previous: string, next: string) => {
        if (!next || next === previous || tags[group][next]) return;

        const rebuilt: Record<string, Tag> = {};
        for (const [key, tag] of Object.entries(tags[group])) rebuilt[key === previous ? next : key] = tag;
        onChange({ ...tags, [group]: rebuilt });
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
    };

    return (
        <div>
            {GROUPS.map((group) => (
                <section className="admin-card" key={group.id}>
                    <h2 className="admin-card__title">{group.title}</h2>
                    <p className="admin-hint">{group.description}</p>

                    {Object.entries(tags[group.id]).map(([key, tag]) => (
                        <article className="admin-item" key={key}>
                            <div className="admin-item__head">
                                <span className="admin-item__title">{tag.name || key}</span>
                                <ItemActions onRemove={() => removeEntry(group.id, key)} removeLabel={`Remove ${key}`} />
                            </div>

                            <div className="admin-grid admin-grid--2">
                                <TextField
                                    label="Key"
                                    value={key}
                                    onChange={(value) => renameEntry(group.id, key, value)}
                                    hint="What projects and formations refer to."
                                />
                                <TextField
                                    label="Displayed name"
                                    value={tag.name}
                                    onChange={(value) => updateEntry(group.id, key, { name: value })}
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
                                    hint="Shown as {category} in the tag popover."
                                />
                            </div>
                        </article>
                    ))}

                    <button type="button" className="btn" onClick={() => addEntry(group.id)}>
                        Add {group.id === 'tags' ? 'skill' : 'technology'}
                    </button>
                </section>
            ))}
        </div>
    );
};

export default SkillsEditor;
