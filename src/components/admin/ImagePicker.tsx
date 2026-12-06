import { useRef, useState } from 'react';
import type { FunctionComponent } from 'react';
import { resolveAsset } from '../../data/assets';
import { errorMessage } from './helpers';

interface ImagePickerProps {
    label: string;
    /** The path shown in the field. Omit it for a blog picture, which is inserted into the body instead. */
    value?: string;
    onChange?: (value: string) => void;
    /** Commits the file and answers its path relative to the site root ("blog/shot.png"). */
    onUpload?: (file: File) => Promise<string>;
    onUploaded?: (path: string) => void;
    /** Lists the pictures already in the repository, so an existing one can be picked instead of uploaded again. */
    onBrowse?: () => Promise<string[]>;
    placeholder?: string;
    hint?: string;
}

/** A picture for an entry: a path typed by hand, a file uploaded to the repository, or both. */
const ImagePicker: FunctionComponent<ImagePickerProps> = ({
    label,
    value,
    onChange,
    onUpload,
    onUploaded,
    onBrowse,
    placeholder,
    hint,
}) => {
    const input = useRef<HTMLInputElement>(null);
    const [busy, setBusy] = useState(false);
    const [status, setStatus] = useState<{ tone: 'ok' | 'error'; text: string } | null>(null);
    const [library, setLibrary] = useState<string[] | null>(null);
    const [browsing, setBrowsing] = useState(false);
    const [reading, setReading] = useState(false);

    const upload = async (file: File) => {
        if (!onUpload) return;

        setBusy(true);
        setStatus(null);

        try {
            const path = await onUpload(file);
            if (onChange) onChange(path);
            onUploaded?.(path);
            setStatus({ tone: 'ok', text: `Uploaded to ${path}.` });
            // The new file belongs in the picker the next time it opens.
            setLibrary(null);
        } catch (error) {
            setStatus({ tone: 'error', text: errorMessage(error) });
        } finally {
            setBusy(false);
        }
    };

    const browse = async () => {
        if (!onBrowse) return;
        if (browsing) {
            setBrowsing(false);
            return;
        }

        setBrowsing(true);
        if (library) return;

        setReading(true);
        setStatus(null);

        try {
            setLibrary(await onBrowse());
        } catch (error) {
            setStatus({ tone: 'error', text: errorMessage(error) });
            setBrowsing(false);
        } finally {
            setReading(false);
        }
    };

    return (
        <div className="admin-field">
            <span>{label}</span>

            <div className="admin-image">
                {onChange && (
                    <input
                        type="text"
                        value={value ?? ''}
                        placeholder={placeholder ?? 'images/projects/cover.jpg'}
                        onChange={(event) => onChange(event.target.value)}
                    />
                )}

                {onUpload && (
                    <>
                        <button type="button" className="admin-btn-sm" disabled={busy} onClick={() => input.current?.click()}>
                            {busy ? 'Uploading…' : 'Upload a picture'}
                        </button>
                        <input
                            ref={input}
                            type="file"
                            accept="image/*"
                            className="admin-image__file"
                            onChange={(event) => {
                                const file = event.target.files?.[0];
                                event.target.value = '';
                                if (file) void upload(file);
                            }}
                        />
                    </>
                )}

                {onBrowse && onChange && (
                    <button type="button" className="admin-btn-sm" onClick={() => void browse()}>
                        {reading ? 'Reading…' : browsing ? 'Hide pictures' : 'Choose an existing picture'}
                    </button>
                )}

                {value && <img className="admin-image__preview" src={resolveAsset(value)} alt=""/>}
            </div>

            {browsing && (
                <div className="admin-media">
                    {reading && <span className="admin-hint">Reading public/ on the repository…</span>}
                    {!reading && library?.length === 0 && (
                        <span className="admin-hint">No pictures in the repository yet — upload the first one.</span>
                    )}
                    {!reading && library && library.length > 0 && (
                        <ul className="admin-media__grid">
                            {library.map((path) => (
                                <li key={path}>
                                    <button
                                        type="button"
                                        className={`admin-media__item${path === value ? ' admin-media__item--current' : ''}`}
                                        title={path}
                                        onClick={() => {
                                            onChange?.(path);
                                            setBrowsing(false);
                                        }}
                                    >
                                        <img src={resolveAsset(path)} alt="" loading="lazy"/>
                                        <span>{path.split('/').pop()}</span>
                                    </button>
                                </li>
                            ))}
                        </ul>
                    )}
                </div>
            )}

            {hint && <span className="admin-hint">{hint}</span>}
            {status && (
                <span className={`admin-status admin-status--${status.tone}`} role="status">
                    {status.text}
                </span>
            )}
        </div>
    );
};

export default ImagePicker;
