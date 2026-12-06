import { useCallback, useEffect, useState } from 'react';
import type { FunctionComponent } from 'react';
import { resolveAsset } from '../../data/assets';
import type { Draft } from '../../github/content';
import type { MediaFile } from '../../github/media';
import { unusedMedia } from '../../github/media';
import { errorMessage } from './helpers';

interface MediaReportProps {
    draft: Draft;
    /** Reads the pictures of public/ from the repository. */
    onListMedia: () => Promise<MediaFile[]>;
    /** Commits the deletion of one picture. */
    onDeleteMedia: (file: MediaFile) => Promise<void>;
}

/**
 * Pictures under public/ that nothing points at any more. Removing an entry from the editor only
 * rewrites the JSON, so its picture stays in the repository until it is deleted here.
 */
const MediaReport: FunctionComponent<MediaReportProps> = ({ draft, onListMedia, onDeleteMedia }) => {
    const [media, setMedia] = useState<MediaFile[] | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [reading, setReading] = useState(false);
    /* The picture whose deletion is waiting for a second click. */
    const [pending, setPending] = useState<string | null>(null);
    const [deleting, setDeleting] = useState<string | null>(null);

    const load = useCallback(async () => {
        setReading(true);
        setError(null);

        try {
            setMedia(await onListMedia());
        } catch (failure) {
            setError(errorMessage(failure));
        } finally {
            setReading(false);
        }
    }, [onListMedia]);

    useEffect(() => {
        void load();
    }, [load]);

    const remove = async (file: MediaFile) => {
        setDeleting(file.path);
        setError(null);

        try {
            await onDeleteMedia(file);
            setMedia((current) => (current ? current.filter((item) => item.path !== file.path) : current));
            setPending(null);
        } catch (failure) {
            setError(errorMessage(failure));
        } finally {
            setDeleting(null);
        }
    };

    const unused = media ? unusedMedia(media, draft) : [];

    return (
        <div>
            <p className="admin-hint">
                Pictures stored in <code>public/</code> that no project cover, logo or article points at. Removing an entry
                leaves its file in the repository; deleting one here commits the deletion straight away.
            </p>

            <div className="admin-media__actions">
                <button type="button" className="admin-btn-sm" onClick={() => void load()} disabled={reading}>
                    {reading ? 'Reading public/…' : 'Refresh the list'}
                </button>
                {media && (
                    <span className="admin-hint">
                        {media.length} picture{media.length === 1 ? '' : 's'} in the repository · {unused.length} unused
                    </span>
                )}
            </div>

            {error && (
                <p className="admin-status admin-status--error" role="status">
                    {error}
                </p>
            )}

            {media && unused.length === 0 && !reading && (
                <p className="admin-status admin-status--ok" role="status">
                    Every picture in the repository is used.
                </p>
            )}

            {unused.length > 0 && (
                <ul className="admin-media__report">
                    {unused.map((file) => (
                        <li key={file.path}>
                            <img src={resolveAsset(file.path)} alt=""/>
                            <span className="admin-media__path">{file.path}</span>

                            {pending === file.path ? (
                                <span className="admin-media__confirm">
                                    <button
                                        type="button"
                                        className="admin-btn-sm admin-btn-sm--danger"
                                        disabled={deleting === file.path}
                                        onClick={() => void remove(file)}
                                    >
                                        {deleting === file.path ? 'Deleting…' : 'Delete for good'}
                                    </button>
                                    <button
                                        type="button"
                                        className="admin-btn-sm"
                                        disabled={deleting === file.path}
                                        onClick={() => setPending(null)}
                                    >
                                        Cancel
                                    </button>
                                </span>
                            ) : (
                                <button type="button" className="admin-btn-sm admin-btn-sm--danger" onClick={() => setPending(file.path)}>
                                    Delete
                                </button>
                            )}
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
};

export default MediaReport;
