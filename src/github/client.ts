import { GITHUB } from './config';
import { describeUnknown, logError, logInfo, logSuccess } from './log';

const API = 'https://api.github.com';
const TIMEOUT_MS = 25_000;

export type GhUser = {
    login: string;
    name: string | null;
    avatar_url: string;
};

export type GhRepo = {
    full_name: string;
    private: boolean;
    default_branch: string;
    permissions?: { admin: boolean; push: boolean; pull: boolean };
};

export type GhBranch = {
    name: string;
    commit: { sha: string };
};

export type GitHubFailure = {
    kind: 'github';
    /** Short, human-readable cause. Safe to show in the UI. */
    message: string;
    /** HTTP status, or 0 when the request never reached GitHub. */
    status: number;
    /** API path that failed, e.g. `/repos/owner/repo/contents/src/data/profile.json`. */
    path: string;
    /** What to do about it. */
    hint?: string;
    requestId?: string;
    docUrl?: string;
};

type FailureExtra = Pick<GitHubFailure, 'hint' | 'requestId' | 'docUrl'> & { path?: string };

export const gitHubFailure = (message: string, status: number, extra: FailureExtra = {}): GitHubFailure => ({
    kind: 'github',
    message,
    status,
    path: extra.path ?? '',
    hint: extra.hint,
    requestId: extra.requestId,
    docUrl: extra.docUrl,
});

export const isGitHubFailure = (value: unknown): value is GitHubFailure =>
    typeof value === 'object' && value !== null && (value as { kind?: string }).kind === 'github';

type ApiBody = { message?: string; documentation_url?: string };

const parseBody = (text: string): ApiBody => {
    try {
        const parsed: unknown = JSON.parse(text);
        return typeof parsed === 'object' && parsed !== null ? (parsed as ApiBody) : {};
    } catch {
        return {};
    }
};

const resetTime = (response: Response): string | undefined => {
    const reset = Number(response.headers.get('x-ratelimit-reset'));
    if (!Number.isFinite(reset) || reset <= 0) return undefined;
    return new Date(reset * 1000).toLocaleTimeString();
};

const describeStatus = (
    status: number,
    path: string,
    response: Response,
    body: ApiBody
): { message: string; hint?: string } => {
    if (status === 401) {
        return {
            message: 'GitHub did not accept the token (401).',
            hint: 'It may be mistyped, expired or already revoked. Create a new token and paste it again — the token is only ever sent to api.github.com.',
        };
    }

    if (status === 403) {
        if (response.headers.get('x-ratelimit-remaining') === '0') {
            const reset = resetTime(response);
            return {
                message: 'GitHub rate limit reached (403).',
                hint: reset
                    ? `Too many requests from this connection. The limit resets at ${reset}.`
                    : 'Too many requests — wait a few minutes and try again.',
            };
        }

        return {
            message: 'GitHub refused the request (403 Forbidden).',
            hint: 'A fine-grained token needs "Contents: Read and write" on this repository, and the repository must be selected when the token is created. A classic token needs the "repo" scope.',
        };
    }

    if (status === 404) {
        return {
            message: `GitHub answered 404 for ${path}.`,
            hint: `Either ${GITHUB.owner}/${GITHUB.repo} is not visible to this token (fine-grained tokens only see the repositories selected when they were created), or this path does not exist on branch "${GITHUB.branch}".`,
        };
    }

    if (status === 409) {
        return {
            message: 'The file changed on GitHub since it was loaded (409).',
            hint: 'Press "Reload from GitHub", redo the edit and save again.',
        };
    }

    if (status === 422) {
        return {
            message: body.message
                ? `GitHub rejected the change: ${body.message} (422).`
                : 'GitHub rejected the request as invalid (422).',
            hint: 'Usually a missing or stale file sha when overwriting a file.',
        };
    }

    if (status >= 500) {
        return {
            message: `GitHub had a server error (${status}).`,
            hint: "That is on GitHub's side — check githubstatus.com and try again in a few minutes.",
        };
    }

    if (body.message) return { message: `${body.message} (${status}).` };

    return { message: `GitHub API error (${status}).` };
};

const request = async (path: string, token: string, init: RequestInit = {}): Promise<string> => {
    const method = (init.method ?? 'GET').toUpperCase();
    const started = performance.now();
    logInfo(`${method} ${path}`);

    let response: Response;

    try {
        response = await fetch(`${API}${path}`, {
            ...init,
            headers: {
                Authorization: `Bearer ${token}`,
                Accept: 'application/vnd.github+json',
                'X-GitHub-Api-Version': '2022-11-28',
                ...(init.headers as Record<string, string> | undefined),
            },
            signal: AbortSignal.timeout(TIMEOUT_MS),
        });
    } catch (error) {
        const elapsed = Math.round(performance.now() - started);
        const name = error instanceof Error ? error.name : '';

        if (name === 'TimeoutError' || name === 'AbortError') {
            const failure = gitHubFailure(
                `GitHub did not answer within ${Math.round(TIMEOUT_MS / 1000)} s (${method} ${path}).`,
                0,
                { path, hint: 'The request timed out. Check the network, VPN or proxy, then try again.' }
            );
            logError(failure.message, `${elapsed} ms · ${name}`);
            throw failure;
        }

        const failure = gitHubFailure(`The browser could not reach api.github.com (${method} ${path}).`, 0, {
            path,
            hint: `No HTTP status came back, so this is a network problem rather than a token problem: offline, a VPN or proxy, an extension blocking api.github.com, or DNS. Details: ${describeUnknown(error)}`,
        });
        logError(failure.message, `${elapsed} ms · ${describeUnknown(error)}`);
        throw failure;
    }

    const elapsed = Math.round(performance.now() - started);
    const text = await response.text();

    if (!response.ok) {
        const body = parseBody(text);
        const { message, hint } = describeStatus(response.status, path, response, body);
        const failure = gitHubFailure(message, response.status, {
            path,
            hint,
            requestId: response.headers.get('x-github-request-id') ?? undefined,
            docUrl: body.documentation_url,
        });

        logError(
            `← ${response.status} ${method} ${path} (${elapsed} ms)`,
            [hint, failure.requestId && `request ${failure.requestId}`].filter(Boolean).join(' · ') || undefined
        );
        throw failure;
    }

    logSuccess(`← ${response.status} ${method} ${path} (${elapsed} ms)`);
    return text;
};

export const getUser = async (token: string): Promise<GhUser> => {
    const text = await request('/user', token);

    try {
        return JSON.parse(text) as GhUser;
    } catch {
        throw gitHubFailure('GitHub returned an unreadable answer for /user.', 502, { path: '/user' });
    }
};

export const getRepo = async (token: string): Promise<GhRepo> => {
    const path = `/repos/${GITHUB.owner}/${GITHUB.repo}`;
    const text = await request(path, token);

    try {
        return JSON.parse(text) as GhRepo;
    } catch {
        throw gitHubFailure(`GitHub returned an unreadable answer for ${path}.`, 502, { path });
    }
};

export const getBranch = async (token: string): Promise<GhBranch> => {
    const path = `/repos/${GITHUB.owner}/${GITHUB.repo}/branches/${GITHUB.branch}`;
    const text = await request(path, token);

    try {
        return JSON.parse(text) as GhBranch;
    } catch {
        throw gitHubFailure(`GitHub returned an unreadable answer for ${path}.`, 502, { path });
    }
};

export const readFile = async (token: string, filePath: string): Promise<{ sha: string; text: string }> => {
    const path = `/repos/${GITHUB.owner}/${GITHUB.repo}/contents/${filePath}?ref=${GITHUB.branch}`;
    const body = await request(path, token);

    let data: unknown;

    try {
        data = JSON.parse(body);
    } catch {
        throw gitHubFailure(`GitHub returned an unreadable answer for ${filePath}.`, 502, { path, hint: body.slice(0, 200) });
    }

    if (Array.isArray(data)) {
        throw gitHubFailure(`${filePath} is a folder on ${GITHUB.branch}, not a file.`, 422, { path });
    }

    const file = data as { sha?: string; content?: string; size?: number };

    if (!file.sha) {
        throw gitHubFailure(`${filePath} came back without a sha.`, 502, { path });
    }

    if (!file.content) {
        throw gitHubFailure(`${filePath} came back without content.`, 422, {
            path,
            hint:
                typeof file.size === 'number' && file.size > 1_000_000
                    ? 'GitHub does not return files larger than 1 MB through this API — edit that file in the repository instead.'
                    : 'The file looks empty or is a symlink; the editor can only load JSON files with content.',
        });
    }

    try {
        return { sha: file.sha, text: decodeBase64(file.content) };
    } catch (error) {
        throw gitHubFailure(`${filePath} could not be decoded as text.`, 422, { path, hint: describeUnknown(error) });
    }
};

export type DirEntry = { name: string; path: string; sha: string; type: 'file' | 'dir' };

/** Lists the files and sub-folders of a folder; submodules are left out. */
export const listDirEntries = async (token: string, dirPath: string): Promise<DirEntry[]> => {
    const path = `/repos/${GITHUB.owner}/${GITHUB.repo}/contents/${dirPath}?ref=${GITHUB.branch}`;
    const body = await request(path, token);

    let data: unknown;

    try {
        data = JSON.parse(body);
    } catch {
        throw gitHubFailure(`GitHub returned an unreadable answer for ${dirPath}.`, 502, { path, hint: body.slice(0, 200) });
    }

    if (!Array.isArray(data)) {
        throw gitHubFailure(`${dirPath} is a file on ${GITHUB.branch}, not a folder.`, 422, { path });
    }

    return data
        .filter((entry): entry is { name: string; path: string; sha: string; type?: string } => {
            const item = entry as { name?: unknown; path?: unknown; sha?: unknown };
            return typeof item.name === 'string' && typeof item.path === 'string' && typeof item.sha === 'string';
        })
        .filter((entry) => (entry.type ?? 'file') === 'file' || entry.type === 'dir')
        .map((entry) => ({
            name: entry.name,
            path: entry.path,
            sha: entry.sha,
            type: entry.type === 'dir' ? ('dir' as const) : ('file' as const),
        }));
};

/** Lists the files of a folder; folders and submodules are left out. */
export const listDir = async (token: string, dirPath: string): Promise<DirEntry[]> =>
    (await listDirEntries(token, dirPath)).filter((entry) => entry.type === 'file');

export const deleteFile = async (
    token: string,
    filePath: string,
    sha: string,
    message: string
): Promise<void> => {
    logInfo(`Deleting ${filePath}`);

    await request(`/repos/${GITHUB.owner}/${GITHUB.repo}/contents/${filePath}`, token, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message, sha, branch: GITHUB.branch }),
    });
};

const putContent = async (
    token: string,
    file: { path: string; base64: string; message: string; sha?: string }
): Promise<{ sha: string; commitUrl: string }> => {
    const body = JSON.stringify({
        message: file.message,
        content: file.base64,
        branch: GITHUB.branch,
        ...(file.sha ? { sha: file.sha } : {}),
    });

    const answer = await request(`/repos/${GITHUB.owner}/${GITHUB.repo}/contents/${file.path}`, token, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body,
    });

    let data: { content?: { sha?: string }; commit?: { html_url?: string } };

    try {
        data = JSON.parse(answer) as typeof data;
    } catch {
        throw gitHubFailure(`GitHub saved ${file.path} but its answer could not be read. Reload to check the file.`, 502, {
            path: file.path,
        });
    }

    if (!data.content?.sha) {
        throw gitHubFailure(`GitHub saved ${file.path} but returned no sha. Reload to check the file.`, 502, {
            path: file.path,
        });
    }

    return { sha: data.content.sha, commitUrl: data.commit?.html_url ?? '' };
};

export const writeFile = async (
    token: string,
    file: { path: string; text: string; sha?: string; message: string }
): Promise<{ sha: string; commitUrl: string }> => {
    logInfo(`Committing ${file.path}`, `${file.text.length} characters${file.sha ? '' : ' · new file'}`);

    return putContent(token, { path: file.path, base64: encodeBase64(file.text), message: file.message, sha: file.sha });
};

/** A picture: the bytes go to the repository as they are, without a text round trip. */
export const writeBytes = async (
    token: string,
    file: { path: string; bytes: Uint8Array; message: string }
): Promise<{ sha: string; commitUrl: string }> => {
    logInfo(`Uploading ${file.path}`, `${Math.round(file.bytes.length / 1024)} KB · new file`);

    return putContent(token, { path: file.path, base64: encodeBytes(file.bytes), message: file.message });
};

const encodeBytes = (bytes: Uint8Array): string => {
    let binary = '';
    for (const byte of bytes) binary += String.fromCharCode(byte);
    return btoa(binary);
};

const encodeBase64 = (text: string): string => encodeBytes(new TextEncoder().encode(text));

const decodeBase64 = (value: string): string => {
    const binary = atob(value.replace(/\s/g, ''));
    const bytes = Uint8Array.from(binary, (character) => character.charCodeAt(0));
    return new TextDecoder().decode(bytes);
};
