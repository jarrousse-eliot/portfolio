import { useCallback, useEffect, useState } from 'react';
import type { FunctionComponent } from 'react';
import { resolveAsset } from '../../data/assets';
import type { Draft } from '../../github/content';
import { unusedMedia } from '../../github/media';
import { errorMessage } from './helpers';

interface MediaReportProps {
    draft: Draft;
    /** Reads the pictures of public/ from the repository. */
    onListMedia: () => Promise<string[]>;
}

/**
 * Pictures under public/ that nothing points at any more. Removing an entry from the editor only
 * rewrites the JSON, so its picture stays in the repository until it is deleted there.
 */
const MediaReport: FunctionComponent<MediaReportProps> = ({ draft, onListMedia }) => {
    const [media, setMedia] = useState<string[] | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [reading, setReading] = useState(false);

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

    const unused = media ? unusedMedia(media, draft) : [];

    return (
        <div>
            <p className="admin-hint">
                Pictures stored in <code>public/</code> that no project cover, logo or article points at. Removing an entry
                leaves its file in the repository: delete it on GitHub to shrink the site.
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
                    {unused.map((path) => (
                        <li key={path}>
                            <img src={resolveAsset(path)} alt=""/>
                            <span className="admin-media__path">{path}</span>
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
};

export default MediaReport;
