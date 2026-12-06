import { useState } from 'react';
import type { FunctionComponent } from 'react';
import { EXPERIENCE_LANGUAGES } from '../../data/experience';
import type { Experience, ExperienceLanguage, ExperienceText } from '../../data/experience';
import Collapsible from './Collapsible';
import ImagePicker from './ImagePicker';
import { ChipPicker, ItemActions, TextField } from './fields';
import { moveItem } from './helpers';

const LANGUAGE_LABELS: Record<ExperienceLanguage, string> = { fr: 'Français', de: 'Deutsch' };

interface ExperienceEditorProps {
    experience: Experience[];
    skills: string[];
    onChange: (experience: Experience[]) => void;
    onUploadImage?: (file: File) => Promise<string>;
}

const ExperienceEditor: FunctionComponent<ExperienceEditorProps> = ({ experience, skills, onChange, onUploadImage }) => {
    const [fresh, setFresh] = useState<number | null>(null);

    const update = (index: number, patch: Partial<Experience>) => {
        onChange(experience.map((item, position) => (position === index ? { ...item, ...patch } : item)));
    };

    const setText = (index: number, language: ExperienceLanguage, field: keyof ExperienceText, value: string) => {
        const item = experience[index];
        const current = item.translations?.[language] ?? {};

        update(index, { translations: { ...item.translations, [language]: { ...current, [field]: value } } });
    };

    const add = () => {
        onChange([
            ...experience,
            { role: 'New role', company: '', place: '', period: '', start: '', end: '', logo: '', summary: '', skills: [] },
        ]);
        setFresh(experience.length);
    };

    return (
        <div>
            <p className="admin-hint">
                The timeline shows the most recent entry first: <code>Start</code> and <code>End</code> sort the page
                (<code>2026-04</code>), while <code>Period</code> is the text a visitor reads (<code>April – August 2026</code>).
                The wording above is English; a field left empty below falls back to it.
            </p>

            {experience.map((item, index) => (
                <Collapsible
                    key={index}
                    title={item.company || '(new experience)'}
                    defaultOpen={fresh === index}
                    actions={
                        <ItemActions
                            onMoveUp={index > 0 ? () => onChange(moveItem(experience, index, -1)) : undefined}
                            onMoveDown={index < experience.length - 1 ? () => onChange(moveItem(experience, index, 1)) : undefined}
                            onRemove={() => onChange(experience.filter((_, position) => position !== index))}
                            removeLabel={`Remove ${item.company}`}
                        />
                    }
                >
                    <div className="admin-lang">
                        <p className="admin-lang__label">English</p>
                        <div className="admin-grid admin-grid--2">
                            <TextField
                                label="Role"
                                value={item.role}
                                onChange={(value) => update(index, { role: value })}
                                placeholder="Software Engineering Intern"
                            />
                            <TextField
                                label="Company"
                                value={item.company}
                                onChange={(value) => update(index, { company: value })}
                                placeholder="EDF R&D"
                            />
                            <TextField
                                label="Place"
                                value={item.place}
                                onChange={(value) => update(index, { place: value })}
                                placeholder="Fontainebleau, France"
                            />
                            <TextField
                                label="Period (shown)"
                                value={item.period}
                                onChange={(value) => update(index, { period: value })}
                                placeholder="April – August 2026"
                            />
                            <TextField
                                label="Start (YYYY-MM)"
                                value={item.start}
                                onChange={(value) => update(index, { start: value })}
                                placeholder="2026-04"
                                hint="Sorts the timeline with End; not displayed."
                            />
                            <TextField
                                label="End (YYYY-MM)"
                                value={item.end}
                                onChange={(value) => update(index, { end: value })}
                                placeholder="2026-08"
                            />
                        </div>

                        <TextField
                            label="Summary"
                            value={item.summary}
                            onChange={(value) => update(index, { summary: value })}
                            multiline
                            rows={4}
                            hint="One or two sentences shown under the role."
                        />
                    </div>

                    {EXPERIENCE_LANGUAGES.map((language) => {
                        const text = item.translations?.[language];

                        return (
                            <div className="admin-lang" key={language}>
                                <p className="admin-lang__label">{LANGUAGE_LABELS[language]}</p>
                                <div className="admin-grid admin-grid--2">
                                    <TextField
                                        label="Role"
                                        value={text?.role ?? ''}
                                        onChange={(value) => setText(index, language, 'role', value)}
                                        placeholder={item.role}
                                    />
                                    <TextField
                                        label="Place"
                                        value={text?.place ?? ''}
                                        onChange={(value) => setText(index, language, 'place', value)}
                                        placeholder={item.place}
                                    />
                                    <TextField
                                        label="Period (shown)"
                                        value={text?.period ?? ''}
                                        onChange={(value) => setText(index, language, 'period', value)}
                                        placeholder={item.period}
                                    />
                                </div>
                                <TextField
                                    label="Summary"
                                    value={text?.summary ?? ''}
                                    onChange={(value) => setText(index, language, 'summary', value)}
                                    placeholder={item.summary}
                                    multiline
                                    rows={4}
                                />
                            </div>
                        );
                    })}

                    <ImagePicker
                        label="Logo"
                        value={item.logo}
                        onChange={(value) => update(index, { logo: value })}
                        onUpload={onUploadImage}
                        placeholder="images/logos/edf.png"
                        hint="images/logos/edf.png, or upload a file to public/images/logos/."
                    />

                    <ChipPicker
                        label="Skills & technologies"
                        options={skills}
                        selected={item.skills}
                        onChange={(selected) => update(index, { skills: selected })}
                    />
                </Collapsible>
            ))}

            <button type="button" className="btn" onClick={add}>
                Add experience
            </button>
        </div>
    );
};

export default ExperienceEditor;
