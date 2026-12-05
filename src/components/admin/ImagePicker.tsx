import { useRef, useState } from 'react';
import type { FunctionComponent } from 'react';
import { resolveAsset } from '../../data/assets';

interface ImagePickerProps {
    label: string;
    /** The path shown in the field. Omit it for a blog picture, which is inserted into the body instead. */
    value?: string;
    onChange?: (value: string) => void;
    /** Commits the file and answers its path relative to the site root ("blog/shot.png"). */
    onUpload?: (file: File) => Promise<string>;
    onUploaded?: (path: string) => void;
    placeholder?: string;
    hint?: string;
}

const message = (error: unknown): string => {
    if (typeof error === 'object' && error !== null && 'message' in error) return String((error as { message: unknown }).message);
    return 'The upload failed. Check the connection log below.';
};

/** A picture for an entry: a path typed by hand, a file uploaded to the repository, or both. */
const ImagePicker: FunctionComponent<ImagePickerProps> = ({ label, value, onChange, onUpload, onUploaded, placeholder, hint }) => {
    const input = useRef<HTMLInputElement>(null);
    const [busy, setBusy] = useState(false);
    const [status, setStatus] = useState<{ tone: 'ok' | 'error'; text: string } | null>(null);

    const upload = async (file: File) => {
        if (!onUpload) return;

        setBusy(true);
        setStatus(null);

        try {
            const path = await onUpload(file);
            if (onChange) onChange(path);
            onUploaded?.(path);
            setStatus({ tone: 'ok', text: `Uploaded to ${path}.` });
        } catch (error) {
            setStatus({ tone: 'error', text: message(error) });
        } finally {
            setBusy(false);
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

                {value && <img className="admin-image__preview" src={resolveAsset(value)} alt=""/>}
            </div>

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
