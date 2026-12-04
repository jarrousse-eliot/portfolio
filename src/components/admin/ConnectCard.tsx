import { useState } from 'react';
import type { FunctionComponent } from 'react';
import { GITHUB, TOKEN_URL } from '../../github/config';
import { cleanToken } from '../../github/session';
import type { CheckResult } from '../../github/diagnostics';

interface ConnectCardProps {
    onConnect: (token: string, remember: boolean) => void;
    onCheck: (token: string) => void;
    error: string | null;
    hint: string | null;
    loading: boolean;
    checking: boolean;
    checks: CheckResult[];
}

const ConnectCard: FunctionComponent<ConnectCardProps> = ({
    onConnect,
    onCheck,
    error,
    hint,
    loading,
    checking,
    checks = [],
}) => {
    const [token, setToken] = useState('');
    const [remember, setRemember] = useState(false);

    const cleaned = cleanToken(token);
    const ready = !loading && cleaned.length > 10;

    const prefixNote =
        cleaned.length === 0
            ? null
            : cleaned.startsWith('github_pat_')
              ? 'Fine-grained token detected.'
              : cleaned.startsWith('ghp_')
                ? 'Classic token detected — it needs the "repo" scope.'
                : 'This does not look like a GitHub token: fine-grained tokens start with github_pat_.';

    return (
        <section className="admin-card">
            <h2 className="admin-card__title">Connect GitHub</h2>
            <p className="admin-hint">
                Saving commits directly to <code>{GITHUB.owner}/{GITHUB.repo}</code> on <code>{GITHUB.branch}</code>, so you need a
                token that can write to that one repository.
            </p>

            <ol className="admin-steps">
                <li>
                    Open{' '}
                    <a href={TOKEN_URL} target="_blank" rel="noopener noreferrer">
                        github.com/settings/personal-access-tokens/new
                    </a>
                    .
                </li>
                <li>
                    Repository access: only <code>{GITHUB.repo}</code>. Permissions: <strong>Contents → Read and write</strong>. Pick an
                    expiry date.
                </li>
                <li>Generate the token, then paste it here.</li>
            </ol>

            <form
                className="admin-connect"
                onSubmit={(event) => {
                    event.preventDefault();
                    onConnect(cleaned, remember);
                }}
            >
                <label className="admin-field">
                    <span>Token</span>
                    <input
                        type="password"
                        value={token}
                        onChange={(event) => setToken(event.target.value)}
                        placeholder="github_pat_…"
                        autoComplete="new-password"
                        spellCheck={false}
                    />
                    {prefixNote && <span className="admin-hint">{prefixNote}</span>}
                </label>

                <label className="admin-check">
                    <input type="checkbox" checked={remember} onChange={(event) => setRemember(event.target.checked)} />
                    Keep me connected on this device
                </label>

                <button type="submit" className="btn" disabled={!ready}>
                    {loading ? 'Connecting…' : 'Connect GitHub'}
                </button>

                <button
                    type="button"
                    className="admin-btn-sm"
                    onClick={() => onCheck(cleaned)}
                    disabled={checking || cleaned.length === 0}
                >
                    {checking ? 'Checking…' : 'Run connection check'}
                </button>
            </form>

            {error && (
                <p className="admin-status admin-status--error" role="alert">
                    {error}
                    {hint && <span className="admin-status__hint">{hint}</span>}
                </p>
            )}

            {checks.length > 0 && (
                <ul className="admin-checks">
                    {checks.map((result) => (
                        <li key={result.id} className={`admin-check-row admin-check-row--${result.state}`}>
                            <span className="admin-check-row__dot" aria-hidden="true" />
                            <span className="admin-check-row__text">
                                <strong>{result.label}</strong>
                                <span className="admin-hint"> {result.detail}</span>
                            </span>
                        </li>
                    ))}
                </ul>
            )}

            <p className="admin-hint">
                The token is only sent to <code>api.github.com</code> — this site has no server. It stays in this browser tab unless you
                tick the box, and “Disconnect” deletes it. A token kept on this device is readable by every other site published under
                the same GitHub Pages domain, so leave the box unticked on a shared computer.
            </p>
        </section>
    );
};

export default ConnectCard;
