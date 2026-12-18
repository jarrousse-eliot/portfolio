import { useCallback, useEffect, useMemo, useState } from 'react';
import type { FunctionComponent } from 'react';
import BlogEditor from '../components/admin/BlogEditor';
import ConnectCard from '../components/admin/ConnectCard';
import CopyEditor from '../components/admin/CopyEditor';
import ExperienceEditor from '../components/admin/ExperienceEditor';
import FormationsEditor from '../components/admin/FormationsEditor';
import LogPanel from '../components/admin/LogPanel';
import MediaReport from '../components/admin/MediaReport';
import ProfileEditor from '../components/admin/ProfileEditor';
import { usePageMeta } from '../components/usePageMeta';
import ProjectsEditor from '../components/admin/ProjectsEditor';
import SkillsEditor from '../components/admin/SkillsEditor';
import { deleteFile, getUser, isGitHubFailure, writeBytes, writeFile } from '../github/client';
import type { GhUser, GitHubFailure } from '../github/client';
import { GITHUB } from '../github/config';
import { diffContent, loadContent, serialise } from '../github/content';
import type { Draft } from '../github/content';
import { runDiagnostics } from '../github/diagnostics';
import { listMedia } from '../github/media';
import type { MediaFile } from '../github/media';
import type { CheckResult } from '../github/diagnostics';
import { describeUnknown, logError, logInfo, logSuccess, logWarn } from '../github/log';
import { cleanToken, clearToken, loadToken, saveToken } from '../github/session';
import '../styles/admin.css';

type Tab = 'projects' | 'blog' | 'formations' | 'experience' | 'skills' | 'media' | 'copy' | 'profile';

const TABS: { id: Tab; label: string }[] = [
    { id: 'projects', label: 'Projects' },
    { id: 'blog', label: 'Blog' },
    { id: 'formations', label: 'Formations' },
    { id: 'experience', label: 'Experience' },
    { id: 'skills', label: 'Skills & technologies' },
    { id: 'media', label: 'Media' },
    { id: 'copy', label: 'Text & labels' },
    { id: 'profile', label: 'Profile' },
];

const Admin: FunctionComponent = () => {
    const [token, setToken] = useState<string | null>(() => loadToken());
    usePageMeta('Site content', 'Edit the content of the portfolio.');
    const [user, setUser] = useState<GhUser | null>(null);
    const [draft, setDraft] = useState<Draft | null>(null);
    const [base, setBase] = useState<Draft | null>(null);
    const [shas, setShas] = useState<Record<string, string>>({});
    const [indents, setIndents] = useState<Record<string, number>>({});
    const [created, setCreated] = useState<string[]>([]);
    const [error, setError] = useState<string | null>(null);
    const [hint, setHint] = useState<string | null>(null);
    const [notice, setNotice] = useState<string | null>(null);
    const [saving, setSaving] = useState(false);
    const [checking, setChecking] = useState(false);
    const [checks, setChecks] = useState<CheckResult[]>([]);
    const [tab, setTab] = useState<Tab>('projects');
    const [reloadKey, setReloadKey] = useState(0);

    useEffect(() => {
        if (!token) return;

        let cancelled = false;

        const load = async () => {
            try {
                logInfo('Checking the token against GET /user');
                const account = await getUser(token);
                if (cancelled) return;

                setUser(account);
                logSuccess(`Signed in as ${account.login}`);

                const content = await loadContent(token);
                if (cancelled) return;

                setDraft(content.draft);
                setBase(structuredClone(content.draft));
                setShas(content.shas);
                setIndents(content.indents);
                setCreated(content.created);
                setError(null);
                setHint(null);
            } catch (loadError) {
                if (cancelled) return;

                const failure = isGitHubFailure(loadError) ? loadError : null;
                const message = failure?.message ?? 'Could not reach GitHub. Check your connection and try again.';
                const detail = failure?.hint ?? describeUnknown(loadError);

                setUser(null);
                setHint(failure?.hint ?? null);
                logError(message, detail);

                if (failure?.status === 401) {
                    clearToken();
                    setToken(null);
                    setError(`${message} The saved token was removed from this browser — paste a new one.`);
                } else {
                    setError(message);
                }
            }
        };

        void load();

        return () => {
            cancelled = true;
        };
    }, [token, reloadKey]);

    const changes = useMemo(() => (draft && base ? diffContent(draft, base) : []), [draft, base]);

    const connect = (rawToken: string, remember: boolean) => {
        const next = cleanToken(rawToken);
        if (!next) return;

        if (next !== rawToken) logWarn('Removed stray whitespace from the pasted token', `${rawToken.length} → ${next.length} characters`);

        // Only the length is logged: the log is copied to the clipboard, so no token character belongs in it.
        logInfo('Connecting to GitHub', `${GITHUB.owner}/${GITHUB.repo}@${GITHUB.branch} · ${next.length} characters`);
        saveToken(next, remember);

        setError(null);
        setHint(null);
        setNotice(null);
        setUser(null);
        setDraft(null);
        setBase(null);
        setCreated([]);
        setChecks([]);
        setToken(next);
    };

    const disconnect = () => {
        logInfo('Disconnected, token removed from this browser');
        clearToken();
        setToken(null);
        setUser(null);
        setDraft(null);
        setBase(null);
        setShas({});
        setCreated([]);
        setChecks([]);
        setError(null);
        setHint(null);
        setNotice(null);
    };

    const reload = () => {
        logInfo('Reloading the content from GitHub');
        setError(null);
        setHint(null);
        setNotice(null);
        setDraft(null);
        setBase(null);
        setReloadKey((key) => key + 1);
    };

    const check = async (rawToken: string) => {
        const next = cleanToken(rawToken);
        if (!next) return;

        setChecking(true);
        setChecks([]);
        setError(null);
        setHint(null);
        setNotice(null);

        try {
            const results = await runDiagnostics(next);
            setChecks(results);

            const failed = results.filter((result) => result.state === 'fail');
            if (failed.length > 0) {
                setError(`${failed.length} check${failed.length === 1 ? '' : 's'} failed.`);
                setHint('Open the connection log below: it lists every request, its status and the reason.');
            } else {
                setNotice('All checks passed — press "Connect GitHub" to start editing.');
            }
        } finally {
            setChecking(false);
        }
    };

    const save = async () => {
        if (!token || !draft || changes.length === 0) return;

        setSaving(true);
        setError(null);
        setHint(null);
        setNotice(null);

        const nextShas = { ...shas };
        const committed: string[] = [];
        logInfo(`Saving ${changes.length} file${changes.length === 1 ? '' : 's'} to ${GITHUB.branch}`);

        try {
            for (const change of changes) {
                const fileName = change.path.split('/').pop() ?? change.path;

                if (change.kind === 'delete') {
                    await deleteFile(token, change.path, nextShas[change.path] ?? '', `content: remove ${fileName} from the site editor`);
                    delete nextShas[change.path];
                    committed.push(change.path);
                    logSuccess(`Deleted ${change.path}`);
                    continue;
                }

                const result = await writeFile(token, {
                    path: change.path,
                    text: change.kind === 'json' ? serialise(change.value, indents[change.path]) : change.text,
                    sha: nextShas[change.path],
                    message: `content: update ${fileName} from the site editor`,
                });
                nextShas[change.path] = result.sha;
                committed.push(change.path);
                logSuccess(`Committed ${change.path}`, result.commitUrl || undefined);
            }

            setShas(nextShas);
            setBase(draft);
            setCreated([]);

            const message = `Committed ${committed.length} file${committed.length === 1 ? '' : 's'} to ${GITHUB.owner}/${GITHUB.repo} (${GITHUB.branch}). The live site updates once the deploy workflow has run.`;
            setNotice(message);
            logSuccess('Save finished', message);
        } catch (saveError) {
            const failure: GitHubFailure | null = isGitHubFailure(saveError) ? saveError : null;
            const detail = failure?.hint ?? describeUnknown(saveError);
            const message = failure?.message ?? 'The commit failed. Check your connection and try again.';

            setShas(nextShas);
            setHint(failure?.hint ?? null);
            setError(
                committed.length === 0
                    ? message
                    : `${message} ${committed.length} file${committed.length === 1 ? ' was' : 's were'} committed before the failure.`
            );
            logError('Save failed', detail);
        } finally {
            setSaving(false);
        }
    };

    /**
     * Pictures are files, not text: the draft cannot carry them, so the upload commits straight
     * away and the field keeps the path it answers. The folder is a path in public/
     * ("public/blog", "public/images/projects").
     */
    const uploadImage = async (file: File, folder: string): Promise<string> => {
        if (!token) throw new Error('Connect GitHub before uploading a picture.');
        if (!file.type.startsWith('image/')) throw new Error(`${file.name} is not an image.`);
        if (file.size > 4_000_000) {
            throw new Error(`${file.name} is ${(file.size / 1_000_000).toFixed(1)} MB — keep pictures under 4 MB.`);
        }

        const slug = file.name
            .toLowerCase()
            .replace(/[^a-z0-9.]+/g, '-')
            .replace(/^-+|-+$/g, '');
        const path = `${folder}/${Date.now().toString(36)}-${slug || 'picture.png'}`;
        const bytes = new Uint8Array(await file.arrayBuffer());

        const result = await writeBytes(token, {
            path,
            bytes,
            message: `content: add ${path.split('/').pop()} from the site editor`,
        });
        logSuccess(`Uploaded ${path}`, result.commitUrl || undefined);

        // The site publishes public/ at its root, so the returned path has no "public/" in it.
        return path.replace(/^public\//, '');
    };

    /* The media picker and the unused-pictures report both read public/ from the repository. */
    const listMediaFromGitHub = useCallback(() => (token ? listMedia(token) : Promise.resolve([])), [token]);
    const browseMedia = useCallback(
        () => (token ? listMedia(token).then((files) => files.map((file) => file.path)) : Promise.resolve([])),
        [token]
    );

    const deleteMedia = async (file: MediaFile) => {
        if (!token) throw new Error('Connect GitHub before deleting a picture.');

        await deleteFile(token, `public/${file.path}`, file.sha, `content: delete ${file.path.split('/').pop() ?? file.path}`);
        logSuccess(`Deleted public/${file.path}`);
    };

    /* Skills, tags and technologies share one picker: an internship lists Python as often as Agile. */
    const skillOptions = draft
        ? [...new Set([...Object.keys(draft.tags.tags), ...Object.keys(draft.tags.technologies)])]
        : [];

    const loading = Boolean(token && !draft && !error);
    const connected = Boolean(user && draft && base);

    return (
        <section className="admin">
            <header className="admin__head">
                <h1 className="admin__title">Site content</h1>
                <p className="admin__sub">
                    Edit the portfolio data and commit it to GitHub. Nothing is written until you press save.
                </p>
            </header>

            {!connected && (
                <ConnectCard
                    onConnect={connect}
                    onCheck={(value) => {
                        void check(value);
                    }}
                    error={error}
                    hint={hint}
                    loading={loading}
                    checking={checking}
                    checks={checks}
                />
            )}

            {connected && user && draft && base && (
                <>
                    <div className="admin-bar">
                        <span className="admin-account">
                            <img className="admin-avatar" src={user.avatar_url} alt="" />
                            <span>
                                <strong>{user.login}</strong>
                                <span className="admin-hint">
                                    {' '}
                                    · {GITHUB.owner}/{GITHUB.repo}@{GITHUB.branch}
                                </span>
                            </span>
                        </span>
                        <span className="admin-bar__actions">
                            <button type="button" className="admin-btn-sm" onClick={reload}>
                                Reload from GitHub
                            </button>
                            <button type="button" className="admin-btn-sm admin-btn-sm--danger" onClick={disconnect}>
                                Disconnect
                            </button>
                        </span>
                    </div>

                    {created.length > 0 && (
                        <p className="admin-hint">
                            {created.map((path) => path.split('/').pop()).join(', ')} does not exist on {GITHUB.branch} yet — it will
                            be created when you save.
                        </p>
                    )}

                    <div className="admin-tabs" role="tablist" aria-label="Content sections">
                        {TABS.map((item) => (
                            <button
                                key={item.id}
                                type="button"
                                role="tab"
                                className="admin-tab"
                                aria-selected={tab === item.id}
                                onClick={() => setTab(item.id)}
                            >
                                {item.label}
                            </button>
                        ))}
                    </div>

                    {tab === 'projects' && (
                        <ProjectsEditor
                            projects={draft.projects}
                            locales={draft.locales}
                            technologies={Object.keys(draft.tags.technologies)}
                            tags={Object.keys(draft.tags.tags)}
                            // Functional updates: one action often changes projects *and* locales,
                            // and spreading the captured draft would undo the first change.
                            onChange={(projects) => setDraft((current) => (current ? { ...current, projects } : current))}
                            onLocalesChange={(locales) => setDraft((current) => (current ? { ...current, locales } : current))}
                            onUploadImage={(file) => uploadImage(file, 'public/images/projects')}
                            onBrowseMedia={browseMedia}
                        />
                    )}

                    {tab === 'blog' && (
                        <BlogEditor
                            posts={draft.posts}
                            onChange={(posts) => setDraft((current) => (current ? { ...current, posts } : current))}
                            onUploadImage={(file) => uploadImage(file, 'public/blog')}
                        />
                    )}

                    {tab === 'formations' && (
                        <FormationsEditor
                            formations={draft.formations}
                            degrees={draft.degrees}
                            skills={skillOptions}
                            onChange={(formations) => setDraft({ ...draft, formations })}
                            onDegreesChange={(degrees) => setDraft((current) => (current ? { ...current, degrees } : current))}
                            onUploadImage={(file) => uploadImage(file, 'public/images/logos')}
                            onBrowseMedia={browseMedia}
                        />
                    )}

                    {tab === 'experience' && (
                        <ExperienceEditor
                            experience={draft.experience}
                            skills={skillOptions}
                            onChange={(experience) => setDraft({ ...draft, experience })}
                            onUploadImage={(file) => uploadImage(file, 'public/images/logos')}
                            onBrowseMedia={browseMedia}
                        />
                    )}

                    {tab === 'skills' && (
                        <SkillsEditor
                            tags={draft.tags}
                            tagLabels={draft.tagLabels}
                            onChange={(tags) => setDraft({ ...draft, tags })}
                            onTagLabelsChange={(tagLabels) => setDraft({ ...draft, tagLabels })}
                        />
                    )}

                    {tab === 'media' && (
                        <MediaReport draft={draft} onListMedia={listMediaFromGitHub} onDeleteMedia={deleteMedia}/>
                    )}

                    {tab === 'copy' && (
                        <CopyEditor
                            copy={draft.copy}
                            onCopyChange={(copy) => setDraft((current) => (current ? { ...current, copy } : current))}
                        />
                    )}

                    {tab === 'profile' && (
                        <ProfileEditor
                            profile={draft.profile}
                            onChange={(profile) => setDraft({ ...draft, profile })}
                            onUploadImage={(file) => uploadImage(file, 'public/images/profile')}
                            onBrowseMedia={browseMedia}
                        />
                    )}

                    <div className="admin-savebar">
                        <button
                            type="button"
                            className="btn"
                            onClick={() => {
                                void save();
                            }}
                            disabled={saving || changes.length === 0}
                        >
                            {saving
                                ? 'Committing…'
                                : changes.length === 0
                                  ? 'No changes'
                                  : `Save ${changes.length} file${changes.length === 1 ? '' : 's'}`}
                        </button>

                        {changes.length > 0 && (
                            <span className="admin-hint">{changes.map((change) => change.path.split('/').pop()).join(', ')}</span>
                        )}
                        {notice && <span className="admin-status admin-status--ok">{notice}</span>}
                        {error && (
                            <span className="admin-status admin-status--error" role="alert">
                                {error}
                                {hint && <span className="admin-status__hint">{hint}</span>}
                            </span>
                        )}
                    </div>
                </>
            )}

            {!connected && !loading && (
                <p className="admin-hint">
                    Connect to edit the projects, articles, timeline, skills, site text and profile.
                </p>
            )}

            <LogPanel />
        </section>
    );
};

export default Admin;
