import { useState } from 'react';
import type { FunctionComponent } from 'react';
import type { Language } from '../../github/content';
import type { Formation } from '../../data/formations';
import { moveItem } from './helpers';
import { ChipPicker, ItemActions, TextField } from './fields';
import Collapsible from './Collapsible';
import ImagePicker from './ImagePicker';
import { missingFormationLanguages } from './translationStatus';
import { LanguageTabs, MissingLanguages } from './translations';

interface FormationsEditorProps {
    formations: Formation[];
    skills: string[];
    onChange: (formations: Formation[]) => void;
    onUploadImage?: (file: File) => Promise<string>;
}

const FormationsEditor: FunctionComponent<FormationsEditorProps> = ({ formations, skills, onChange, onUploadImage }) => {
    const [fresh, setFresh] = useState<number | null>(null);
    /* Which language tab each entry shows; English until another one is picked. */
    const [language, setLanguage] = useState<Record<number, Language>>({});

    const update = (index: number, patch: Partial<Formation>) => {
        onChange(formations.map((formation, position) => (position === index ? { ...formation, ...patch } : formation)));
    };

    /** English lives in the entry itself; French and German ride along in `translations`. */
    const setDegree = (index: number, target: Language, value: string) => {
        onChange(
            formations.map((item, position) => {
                if (position !== index) return item;
                if (target === 'en') return { ...item, degree: value };

                const current = item.translations?.[target] ?? {};
                return { ...item, translations: { ...item.translations, [target]: { ...current, degree: value } } };
            })
        );
    };

    const add = () => {
        onChange([
            ...formations,
            { degree: 'New degree', school: '', year: '', logo: '', link: '', skills: [] },
        ]);
        setFresh(formations.length);
    };

    return (
        <div>
            <p className="admin-hint">
                The order here is the order on the timeline: the most recent entry first. The degree sits on one tab per language;
                a yellow triangle marks a translation still missing. A new student year shows <code>Now</code> when the years
                contain it.
            </p>

            {formations.map((formation, index) => {
                const missing = missingFormationLanguages(formation);
                const active = language[index] ?? 'en';
                const degree = active === 'en' ? formation.degree : formation.translations?.[active]?.degree;

                return (
                    <Collapsible
                        key={index}
                        title={formation.school || '(new formation)'}
                        badge={missing.length > 0 ? <MissingLanguages missing={missing} /> : undefined}
                        badgeTone="warning"
                        defaultOpen={fresh === index}
                        actions={
                            <ItemActions
                                onMoveUp={index > 0 ? () => onChange(moveItem(formations, index, -1)) : undefined}
                                onMoveDown={index < formations.length - 1 ? () => onChange(moveItem(formations, index, 1)) : undefined}
                                onRemove={() => onChange(formations.filter((_, position) => position !== index))}
                                removeLabel={`Remove ${formation.school}`}
                            />
                        }
                    >
                        <div className="admin-grid admin-grid--2">
                            <TextField
                                label="School"
                                value={formation.school}
                                onChange={(value) => update(index, { school: value })}
                                placeholder="ESIEA"
                            />
                            <TextField
                                label="Years"
                                value={formation.year}
                                onChange={(value) => update(index, { year: value })}
                                placeholder="2022-2025"
                                hint="Not translated: 2022-2026 (Now) shows the years and a translated “Now”."
                            />
                            <TextField
                                label="Website"
                                value={formation.link}
                                onChange={(value) => update(index, { link: value })}
                                placeholder="https://…"
                                type="url"
                            />
                            <ImagePicker
                                label="Logo"
                                value={formation.logo}
                                onChange={(value) => update(index, { logo: value })}
                                onUpload={onUploadImage}
                                placeholder="images/logos/esiea.png"
                                hint="images/logos/esiea.png, or upload a file to public/images/logos/."
                            />
                        </div>

                        <LanguageTabs
                            label={formation.school || formation.degree}
                            active={active}
                            missing={missing}
                            onChange={(next) => setLanguage({ ...language, [index]: next })}
                        />

                        <TextField
                            label="Degree"
                            value={degree ?? ''}
                            onChange={(value) => setDegree(index, active, value)}
                            placeholder={active === 'en' ? 'Engineering Cycle - Cybersecurity' : formation.degree}
                            hint={`Shown on the timeline and in the page lead. Saved in formations.json.`}
                        />

                        <ChipPicker
                            label="Skills & technologies"
                            options={skills}
                            selected={formation.skills}
                            onChange={(selected) => update(index, { skills: selected })}
                        />
                    </Collapsible>
                );
            })}

            <button type="button" className="btn" onClick={add}>
                Add formation
            </button>
        </div>
    );
};

export default FormationsEditor;
