import { useState } from 'react';
import type { FunctionComponent } from 'react';
import type { Language } from '../../github/content';
import type { Experience, ExperienceText } from '../../data/experience';
import Collapsible from './Collapsible';
import ImagePicker from './ImagePicker';
import { ChipPicker, ItemActions, TextField } from './fields';
import { moveItem } from './helpers';
import { missingExperienceLanguages } from './translationStatus';
import { LanguageTabs, MissingLanguages } from './translations';

interface ExperienceEditorProps {
    experience: Experience[];
    skills: string[];
    onChange: (experience: Experience[]) => void;
    onUploadImage?: (file: File) => Promise<string>;
    /** Lists the pictures already in the repository, to pick one instead of uploading again. */
    onBrowseMedia?: () => Promise<string[]>;
}

const ExperienceEditor: FunctionComponent<ExperienceEditorProps> = ({
    experience,
    skills,
    onChange,
    onUploadImage,
    onBrowseMedia,
}) => {
    const [fresh, setFresh] = useState<number | null>(null);
    /* Which language tab each entry shows; English until another one is picked. */
    const [language, setLanguage] = useState<Record<number, Language>>({});

    const update = (index: number, patch: Partial<Experience>) => {
        onChange(experience.map((item, position) => (position === index ? { ...item, ...patch } : item)));
    };

    /** English lives in the entry itself; French and German ride along in `translations`. */
    const setText = (index: number, target: Language, field: keyof ExperienceText, value: string) => {
        onChange(
            experience.map((item, position) => {
                if (position !== index) return item;
                if (target === 'en') return { ...item, [field]: value };

                const current = item.translations?.[target] ?? {};
                return { ...item, translations: { ...item.translations, [target]: { ...current, [field]: value } } };
            })
        );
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
                Role, place, period and summary sit on one tab per language; a yellow triangle marks a translation still missing a
                field.
            </p>

            {experience.map((item, index) => {
                const missing = missingExperienceLanguages(item);
                const active = language[index] ?? 'en';
                const text = active === 'en' ? item : item.translations?.[active];

                return (
                    <Collapsible
                        key={index}
                        title={item.company || '(new experience)'}
                        badge={missing.length > 0 ? <MissingLanguages missing={missing}/> : undefined}
                        badgeTone="warning"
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
                        <div className="admin-grid admin-grid--2">
                            <TextField
                                label="Company"
                                value={item.company}
                                onChange={(value) => update(index, { company: value })}
                                placeholder="EDF R&D"
                                hint="Not translated."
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

                        <LanguageTabs
                            label={item.company || item.role}
                            active={active}
                            missing={missing}
                            onChange={(next) => setLanguage({ ...language, [index]: next })}
                        />

                        <div className="admin-grid admin-grid--2">
                            <TextField
                                label="Role"
                                value={text?.role ?? ''}
                                onChange={(value) => setText(index, active, 'role', value)}
                                placeholder={active === 'en' ? 'Software Engineering Intern' : item.role}
                            />
                            <TextField
                                label="Place"
                                value={text?.place ?? ''}
                                onChange={(value) => setText(index, active, 'place', value)}
                                placeholder={active === 'en' ? 'Fontainebleau, France' : item.place}
                            />
                            <TextField
                                label="Period (shown)"
                                value={text?.period ?? ''}
                                onChange={(value) => setText(index, active, 'period', value)}
                                placeholder={active === 'en' ? 'April – August 2026' : item.period}
                            />
                        </div>

                        <TextField
                            label="Summary"
                            value={text?.summary ?? ''}
                            onChange={(value) => setText(index, active, 'summary', value)}
                            placeholder={active === 'en' ? 'One or two sentences shown under the role.' : item.summary}
                            multiline
                            rows={4}
                        />

                        <ImagePicker
                            label="Logo"
                            value={item.logo}
                            onChange={(value) => update(index, { logo: value })}
                            onUpload={onUploadImage}
                            onBrowse={onBrowseMedia}
                            placeholder="images/logos/edf.png"
                            hint="images/logos/edf.png, or upload a file to public/images/logos/."
                        />

                        <TextField
                            label="Logo alt text (optional)"
                            value={item.logoAlt ?? ''}
                            onChange={(value) => update(index, { logoAlt: value })}
                            placeholder="EDF logo"
                            hint="Describes the logo for screen readers; empty uses the company name."
                        />

                        <ChipPicker
                            label="Skills & technologies"
                            options={skills}
                            selected={item.skills}
                            onChange={(selected) => update(index, { skills: selected })}
                        />
                    </Collapsible>
                );
            })}

            <button type="button" className="btn" onClick={add}>
                Add experience
            </button>
        </div>
    );
};

export default ExperienceEditor;
