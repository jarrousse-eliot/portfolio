import { useSyncExternalStore } from 'react';
import type { FunctionComponent } from 'react';
import { clearLog, formatLog, getLog, subscribeLog } from '../../github/log';

const stamp = (date: Date) =>
    `${date.toLocaleTimeString(undefined, { hour12: false })}.${String(date.getMilliseconds()).padStart(3, '0')}`;

const LogPanel: FunctionComponent = () => {
    const entries = useSyncExternalStore(subscribeLog, getLog);

    const copy = async () => {
        try {
            await navigator.clipboard.writeText(formatLog());
        } catch {
            /* the clipboard can be blocked; the entries stay readable below */
        }
    };

    return (
        <section className="admin-card admin-log">
            <div className="admin-log__head">
                <h2 className="admin-card__title">Connection log</h2>
                <span className="admin-bar__actions">
                    <button type="button" className="admin-btn-sm" onClick={() => void copy()} disabled={entries.length === 0}>
                        Copy
                    </button>
                    <button type="button" className="admin-btn-sm" onClick={clearLog} disabled={entries.length === 0}>
                        Clear
                    </button>
                </span>
            </div>

            {entries.length === 0 ? (
                <p className="admin-hint">Nothing logged yet. Connect GitHub or run the connection check to fill this in.</p>
            ) : (
                <ol className="admin-log__list">
                    {entries.map((entry) => (
                        <li key={entry.id} className={`admin-log__row admin-log__row--${entry.level}`}>
                            <span className="admin-log__time">{stamp(entry.at)}</span>
                            <span className="admin-log__message">
                                {entry.message}
                                {entry.detail && <span className="admin-log__detail"> — {entry.detail}</span>}
                            </span>
                        </li>
                    ))}
                </ol>
            )}
        </section>
    );
};

export default LogPanel;
