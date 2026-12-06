import type { FunctionComponent } from 'react';

interface TextFieldProps {
    label: string;
    value: string;
    onChange: (value: string) => void;
    placeholder?: string;
    hint?: string;
    type?: 'text' | 'url' | 'email' | 'tel' | 'number' | 'password' | 'date';
    multiline?: boolean;
    rows?: number;
    min?: number;
    max?: number;
    step?: number;
}

export const TextField: FunctionComponent<TextFieldProps> = ({
    label,
    value,
    onChange,
    placeholder,
    hint,
    type = 'text',
    multiline = false,
    rows,
    min,
    max,
    step,
}) => (
    <label className="admin-field">
        <span>{label}</span>
        {multiline ? (
            <textarea rows={rows} value={value} placeholder={placeholder} onChange={(event) => onChange(event.target.value)} />
        ) : (
            <input
                type={type}
                value={value}
                placeholder={placeholder}
                min={min}
                max={max}
                step={step}
                onChange={(event) => onChange(event.target.value)}
            />
        )}
        {hint && <span className="admin-hint">{hint}</span>}
    </label>
);

interface SelectFieldProps {
    label: string;
    value: string;
    options: { value: string; label: string }[];
    onChange: (value: string) => void;
    hint?: string;
}

export const SelectField: FunctionComponent<SelectFieldProps> = ({ label, value, options, onChange, hint }) => (
    <label className="admin-field">
        <span>{label}</span>
        <select value={value} onChange={(event) => onChange(event.target.value)}>
            {options.map((option) => (
                <option key={option.value} value={option.value}>
                    {option.label}
                </option>
            ))}
        </select>
        {hint && <span className="admin-hint">{hint}</span>}
    </label>
);

interface ChipPickerProps {
    label: string;
    options: string[];
    selected: string[];
    onChange: (selected: string[]) => void;
}

export const ChipPicker: FunctionComponent<ChipPickerProps> = ({ label, options, selected, onChange }) => {
    const toggle = (option: string) => {
        onChange(selected.includes(option) ? selected.filter((item) => item !== option) : [...selected, option]);
    };
    const unknown = selected.filter((item) => !options.includes(item));

    return (
        <div className="admin-field">
            <span>{label}</span>
            {options.length === 0 ? (
                <span className="admin-hint">Nothing to choose from yet — add entries in the skills tab.</span>
            ) : (
                <div className="admin-chips">
                    {options.map((option) => (
                        <button
                            key={option}
                            type="button"
                            className="admin-chip"
                            aria-pressed={selected.includes(option)}
                            onClick={() => toggle(option)}
                        >
                            {option}
                        </button>
                    ))}
                </div>
            )}
            {unknown.length > 0 && <span className="admin-hint">Missing from the tag list: {unknown.join(', ')}</span>}
        </div>
    );
};

interface CheckFieldProps {
    label: string;
    checked: boolean;
    onChange: (checked: boolean) => void;
    hint?: string;
}

export const CheckField: FunctionComponent<CheckFieldProps> = ({ label, checked, onChange, hint }) => (
    <label className="admin-field admin-check">
        <span className="admin-check__row">
            <input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} />
            {label}
        </span>
        {hint && <span className="admin-hint">{hint}</span>}
    </label>
);

interface ItemActionsProps {
    onMoveUp?: () => void;
    onMoveDown?: () => void;
    onRemove: () => void;
    removeLabel?: string;
    /** The entry is still referenced elsewhere: the button stays visible but inert. */
    removeDisabled?: boolean;
}

export const ItemActions: FunctionComponent<ItemActionsProps> = ({
    onMoveUp,
    onMoveDown,
    onRemove,
    removeLabel = 'Remove',
    removeDisabled = false,
}) => (
    <div className="admin-item__actions">
        <button type="button" className="admin-btn-sm" onClick={onMoveUp} disabled={!onMoveUp} aria-label="Move up">
            <i className="fa-solid fa-arrow-up" aria-hidden="true" />
        </button>
        <button type="button" className="admin-btn-sm" onClick={onMoveDown} disabled={!onMoveDown} aria-label="Move down">
            <i className="fa-solid fa-arrow-down" aria-hidden="true" />
        </button>
        <button
            type="button"
            className="admin-btn-sm admin-btn-sm--danger"
            onClick={onRemove}
            disabled={removeDisabled}
            aria-label={removeLabel}
        >
            <i className="fa-solid fa-trash-can" aria-hidden="true" />
        </button>
    </div>
);
