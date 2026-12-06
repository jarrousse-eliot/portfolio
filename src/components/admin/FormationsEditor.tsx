import { useState } from 'react';
import type { FunctionComponent } from 'react';
import { LANGUAGES } from '../../github/content';
import type { Language } from '../../github/content';
import type { Degree, Formation } from '../../data/formations';
import { degreeById } from '../../data/formations';
import { moveItem, uniqueKey } from './helpers';
import { ChipPicker, ItemActions, SelectField, TextField } from './fields';
import Collapsible from './Collapsible';
import ImagePicker from './ImagePicker';
import { MissingLanguages } from './translations';

interface FormationsEditorProps {
    formations: Formation[];
    degrees: Degree[];
    skills: string[];
    onChange: (formations: Formation[]) => void;
    onDegreesChange: (degrees: Degree[]) => void;
    onUploadImage?: (file: File) => Promise<string>;
    /** Lists the pictures already in the repository, to pick one instead of uploading again. */
    onBrowseMedia?: () => Promise<string[]>;
}

/** The languages of a degree still waiting for a wording; every one has to read well on the timeline. */
const missingDegreeLanguages = (degree: Degree): Language[] =>
    LANGUAGES.filter((language) => !degree[language].trim());

const FormationsEditor: FunctionComponent<FormationsEditorProps> = ({
    formations,
    degrees,
    skills,
    onChange,
    onDegreesChange,
    onUploadImage,
    onBrowseMedia,
}) => {
    const [fresh, setFresh] = useState<number | null>(null);
    const [freshDegree, setFreshDegree] = useState<string | null>(null);

    const update = (index: number, patch: Partial<Formation>) => {
        onChange(formations.map((formation, position) => (position === index ? { ...formation, ...patch } : formation)));
    };

    const add = () => {
        onChange([
            ...formations,
            { degree: degrees[0]?.id ?? '', school: '', year: '', logo: '', link: '', skills: [] },
        ]);
        setFresh(formations.length);
    };

    const updateDegree = (id: string, patch: Partial<Degree>) => {
        onDegreesChange(degrees.map((degree) => (degree.id === id ? { ...degree, ...patch } : degree)));
    };

    const addDegree = () => {
        const id = uniqueKey('new-degree', degrees.map((degree) => degree.id));
        onDegreesChange([...degrees, { id, en: 'New degree', fr: '', de: '' }]);
        setFreshDegree(id);
    };

    const usedBy = (id: string) => formations.filter((formation) => formation.degree === id).length;

    return (
        <div>
            <p className="admin-hint">
                The order here is the order on the timeline: the most recent entry first. A formation picks its degree from
                the list at the bottom, and each degree carries its English, French and German wording. A new student year
                shows <code>Now</code> when the years contain it.
            </p>

            {formations.map((formation, index) => {
                const chosen = degreeById(formation.degree);
                const missing = chosen ? missingDegreeLanguages(chosen) : [];

                return (
                    <Collapsible
                        key={index}
                        title={formation.school || '(new formation)'}
                        badge={chosen ? undefined : 'Degree missing'}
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
                                onBrowse={onBrowseMedia}
                                placeholder="images/logos/esiea.png"
                                hint="images/logos/esiea.png, or upload a file to public/images/logos/."
                            />
                        </div>

                        <TextField
                            label="Logo alt text (optional)"
                            value={formation.logoAlt ?? ''}
                            onChange={(value) => update(index, { logoAlt: value })}
                            placeholder="ESIEA logo"
                            hint="Describes the logo for screen readers; empty uses the school name."
                        />

                        <SelectField
                            label="Degree"
                            value={formation.degree}
                            options={[
                                { value: '', label: 'Choose a degree…' },
                                ...(formation.degree && !chosen
                                    ? [{ value: formation.degree, label: `${formation.degree} (not in the degree list)` }]
                                    : []),
                                ...degrees.map((degree) => ({ value: degree.id, label: degree.en || degree.id })),
                            ]}
                            onChange={(value) => update(index, { degree: value })}
                            hint={
                                chosen
                                    ? `Français : ${chosen.fr || '—'} · Deutsch : ${chosen.de || '—'}${
                                          missing.length > 0 ? ' — its wording is incomplete.' : '.'
                                      }`
                                    : 'Pick one of the managed degrees; add a new one under Degrees below.'
                            }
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

            <Collapsible
                title="Degrees"
                badge={degrees.length === 0 ? 'No degrees yet' : undefined}
                badgeTone="warning"
                defaultOpen={degrees.length === 0}
            >
                <p className="admin-hint">
                    The list a formation points at. A formation is stored with the degree id, so renaming a wording here
                    updates every entry that uses it; adding a cycle is one row with its three translations.
                </p>

                {degrees.map((degree) => {
                    const missing = missingDegreeLanguages(degree);
                    const count = usedBy(degree.id);

                    return (
                        <Collapsible
                            key={degree.id}
                            title={degree.en || '(new degree)'}
                            badge={missing.length > 0 ? <MissingLanguages missing={missing}/> : undefined}
                            badgeTone="warning"
                            defaultOpen={freshDegree === degree.id}
                            actions={
                                <ItemActions
                                    onRemove={() => onDegreesChange(degrees.filter((item) => item.id !== degree.id))}
                                    removeLabel={`Remove ${degree.en}`}
                                    removeDisabled={count > 0}
                                />
                            }
                        >
                            <div className="admin-grid admin-grid--3">
                                <TextField
                                    label="English"
                                    value={degree.en}
                                    onChange={(value) => updateDegree(degree.id, { en: value })}
                                    placeholder="Engineering Cycle - Cybersecurity"
                                />
                                <TextField
                                    label="Français"
                                    value={degree.fr}
                                    onChange={(value) => updateDegree(degree.id, { fr: value })}
                                    placeholder="Cycle Ingénieur - Cybersécurité"
                                />
                                <TextField
                                    label="Deutsch"
                                    value={degree.de}
                                    onChange={(value) => updateDegree(degree.id, { de: value })}
                                    placeholder="Ingenieurstudium - Cybersicherheit"
                                />
                            </div>

                            <p className="admin-hint">
                                Id <code>{degree.id}</code>{' '}
                                {count > 0
                                    ? `— used by ${count} formation${count === 1 ? '' : 's'}: pick another degree there before removing it.`
                                    : '— not used by any formation yet.'}
                            </p>
                        </Collapsible>
                    );
                })}

                <button type="button" className="btn" onClick={addDegree}>
                    Add degree
                </button>
            </Collapsible>
        </div>
    );
};

export default FormationsEditor;
