/**
 * Reads a project's repository: its public facts and its README.
 *
 * These are the unauthenticated endpoints, so everything fails softly: a missing README, a
 * private repository, a self-hosted instance or a rate limit leaves the page with what the
 * site already knows about the project, never with an error. No token is involved, and
 * nothing here is fetched unless a visitor opens a project page.
 */

export type RepoHost = 'github' | 'gitlab' | 'other';

export type Repo = {
    host: RepoHost;
    /** Hostname as written in the URL, e.g. github.com or gitlab.example.org. */
    domain: string;
    /** Owner, or a GitLab namespace such as group/subgroup. */
    owner: string;
    name: string;
    url: string;
};

export type RepoDetails = {
    description: string | null;
    /** Website set on the repository itself, if any. */
    homepage: string | null;
    stars: number | null;
    forks: number | null;
    openIssues: number | null;
    language: string | null;
    license: string | null;
    topics: string[];
    branch: string | null;
    /** ISO timestamp of the last push. */
    updatedAt: string | null;
    archived: boolean;
};

/** Raw README text, plus the directory its relative images live in. */
export type RepoReadme = { text: string; base: string };

const TIMEOUT_MS = 10_000;

/** `HEAD` is the default branch on both hosts, so one ref is enough when we do not know it. */
const REFS = ['HEAD'];
const README_NAMES = ['README.md', 'readme.md'];

export const parseRepoUrl = (url: string): Repo | null => {
    let parsed: URL;
    try {
        parsed = new URL(url);
    } catch {
        return null;
    }

    const parts = parsed.pathname.replace(/^\/+|\/+$/g, '').split('/').filter(Boolean);
    if (parts.length < 2) return null;

    const host: RepoHost = /(^|\.)github\.com$/i.test(parsed.hostname)
        ? 'github'
        : /gitlab/i.test(parsed.hostname)
          ? 'gitlab'
          : 'other';

    // The last two segments name the repository; GitHub URLs keep extra paths (/tree/main).
    const name = (host === 'github' ? parts[1] : parts[parts.length - 1]).replace(/\.git$/i, '');
    const owner = host === 'github' ? parts[0] : parts.slice(0, -1).join('/');
    if (!name || !owner) return null;

    return { host, domain: parsed.hostname, owner, name, url: `${parsed.protocol}//${parsed.hostname}/${owner}/${name}` };
};

const request = async (url: string, accept?: string): Promise<Response | null> => {
    try {
        const response = await fetch(url, {
            headers: accept ? { Accept: accept } : undefined,
            signal: AbortSignal.timeout(TIMEOUT_MS),
        });

        return response.ok ? response : null;
    } catch {
        /* Offline, blocked by an extension, timed out: the caller shows what it has. */
        return null;
    }
};

const asText = (value: unknown): string | null => (typeof value === 'string' && value.trim() !== '' ? value.trim() : null);
const asCount = (value: unknown): number | null => (typeof value === 'number' && Number.isFinite(value) ? value : null);
const asList = (value: unknown): string[] =>
    Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : [];

const asLicense = (value: unknown): string | null => {
    if (typeof value !== 'object' || value === null) return null;
    const license = value as Record<string, unknown>;
    return asText(license.spdx_id) ?? asText(license.name) ?? asText(license.nickname);
};

const githubDetails = async (repo: Repo): Promise<RepoDetails | null> => {
    const response = await request(`https://api.github.com/repos/${repo.owner}/${repo.name}`, 'application/vnd.github+json');
    if (!response) return null;

    const body = (await response.json()) as Record<string, unknown>;

    return {
        description: asText(body.description),
        homepage: asText(body.homepage),
        stars: asCount(body.stargazers_count),
        forks: asCount(body.forks_count),
        openIssues: asCount(body.open_issues_count),
        language: asText(body.language),
        license: asLicense(body.license),
        topics: asList(body.topics),
        branch: asText(body.default_branch),
        updatedAt: asText(body.pushed_at) ?? asText(body.updated_at),
        archived: body.archived === true,
    };
};

const gitlabDetails = async (repo: Repo): Promise<RepoDetails | null> => {
    const id = encodeURIComponent(`${repo.owner}/${repo.name}`);
    const response = await request(`https://${repo.domain}/api/v4/projects/${id}`);
    if (!response) return null;

    const body = (await response.json()) as Record<string, unknown>;

    return {
        description: asText(body.description),
        // GitLab projects have no website field, only the repository page.
        homepage: null,
        stars: asCount(body.star_count),
        forks: asCount(body.forks_count),
        openIssues: asCount(body.open_issues_count),
        // GitLab does not guess one language for a repository.
        language: null,
        license: asLicense(body.license),
        topics: asList(body.topics),
        branch: asText(body.default_branch),
        updatedAt: asText(body.last_activity_at),
        archived: body.archived === true,
    };
};

export const fetchRepoDetails = async (repo: Repo): Promise<RepoDetails | null> => {
    try {
        if (repo.host === 'github') return await githubDetails(repo);
        if (repo.host === 'gitlab') return await gitlabDetails(repo);
    } catch {
        /* Malformed response: same as no answer. */
    }

    return null;
};

/** Where the files of a branch are served raw, with a trailing slash, or null for an unknown host. */
const rawBase = (repo: Repo, ref: string): string | null => {
    if (repo.host === 'github') return `https://raw.githubusercontent.com/${repo.owner}/${repo.name}/${ref}/`;
    if (repo.host === 'gitlab') return `https://${repo.domain}/${repo.owner}/${repo.name}/-/raw/${ref}/`;
    return null;
};

/** A private repository answers with its sign-in page: only plain text is a README. */
const isReadmeResponse = (response: Response): boolean => /^text\/(plain|markdown)/i.test(response.headers.get('content-type') ?? '');

export const fetchReadme = async (repo: Repo, branch: string | null): Promise<RepoReadme | null> => {
    const refs = [branch, ...REFS].filter((ref, index, list): ref is string => Boolean(ref) && list.indexOf(ref) === index);

    for (const ref of refs) {
        const base = rawBase(repo, ref);
        if (!base) return null;

        for (const fileName of README_NAMES) {
            const response = await request(`${base}${fileName}`);
            if (response && isReadmeResponse(response)) return { text: await response.text(), base };
        }
    }

    return null;
};

/**
 * READMEs are written for GitHub's viewer, not for this renderer: badges and centred headers are
 * raw HTML, and images use paths relative to the repository. The HTML goes (its text stays), and
 * relative images are pointed at the raw file so they load here too. Fenced code is left alone.
 */
export const prepareReadme = ({ text, base }: RepoReadme): string => {
    const lines: string[] = [];
    let fenced = false;

    for (const line of text.replace(/\r\n/g, '\n').split('\n')) {
        if (line.trim().startsWith('```')) fenced = !fenced;

        if (fenced) {
            lines.push(line);
            continue;
        }

        lines.push(
            line
                .replace(/<[^>]*>/g, '')
                .replace(
                    /!\[([^\]]*)\]\((?!https?:|\/\/|data:)([^)\s]+)\)/g,
                    (_, alt: string, path: string) => `![${alt}](${base}${path.replace(/^\.?\//, '')})`
                )
        );
    }

    return lines.join('\n').replace(/\n{3,}/g, '\n\n').trim();
};
