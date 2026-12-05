import { useState } from 'react';
import type { FunctionComponent } from 'react';
import type { Formation } from '../../data/formations';
import { moveItem } from './helpers';
import { ChipPicker, ItemActions, TextField } from './fields';
import Collapsible from './Collapsible';
import ImagePicker from './ImagePicker';

interface FormationsEditorProps {
    formations: Formation[];
    skills: string[];
    onChange: (formations: Formation[]) => void;
    onUploadImage?: (file: File) => Promise<string>;
}

const FormationsEditor: FunctionComponent<FormationsEditorProps> = ({ formations, skills, onChange, onUploadImage }) => {
    const [fresh, setFresh] = useState<number | null>(null);

    const update = (index: number, patch: Partial<Formation>) => {
        onChange(formations.map((formation, position) => (position === index ? { ...formation, ...patch } : formation)));
    };

    const add = () => {
        onChange([...formations, { degree: 'new-degree', school: '', year: '', logo: '', link: '', skills: [] }]);
        setFresh(formations.length);
    };

    return (
        <div>
            <p className="admin-hint">
                The order here is the order on the timeline. The degree is a translation key (<code>engineering</code>,{' '}
                <code>preparatory</code>) — a new value is shown as typed until a translation is added in{' '}
                <code>src/locales/*/common.json</code>.
            </p>

            {formations.map((formation, index) => (
                <Collapsible
                    key={index}
                    title={formation.school || '(new formation)'}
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
                            label="Degree (translation key)"
                            value={formation.degree}
                            onChange={(value) => update(index, { degree: value })}
                            placeholder="engineering"
                        />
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

                    <ChipPicker
                        label="Skills & technologies"
                        options={skills}
                        selected={formation.skills}
                        onChange={(selected) => update(index, { skills: selected })}
                    />
                </Collapsible>
            ))}

            <button type="button" className="btn" onClick={add}>
                Add formation
            </button>
        </div>
    );
};

export default FormationsEditor;
