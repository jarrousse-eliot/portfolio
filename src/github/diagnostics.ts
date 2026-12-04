import { getBranch, getRepo, getUser, isGitHubFailure, readFile } from './client';
import { GITHUB } from './config';
import { PATHS } from './content';
import { describeUnknown, logError, logInfo, logSuccess, logWarn } from './log';

export type CheckState = 'ok' | 'warn' | 'fail';

export type CheckResult = {
    id: string;
    label: string;
    state: CheckState;
    detail: string;
};

const failureDetail = (error: unknown): string =>
    isGitHubFailure(error)
        ? [error.message, error.hint].filter(Boolean).join(' ')
        : describeUnknown(error);

/**
 * Never echo token characters: the log is shown on screen, mirrored to the console
 * and copied to the clipboard, so only the length of the pasted value is reported.
 */
const tokenCheck = (token: string): CheckResult => {
    const shape = `(${token.length} characters)`;

    if (token.startsWith('github_pat_')) {
        return { id: 'token', label: 'Token format', state: 'ok', detail: `Fine-grained personal access token ${shape}.` };
    }

    if (token.startsWith('ghp_')) {
        return {
            id: 'token',
            label: 'Token format',
            state: 'warn',
            detail: `Classic token ${shape}. It needs the "repo" scope to write content.`,
        };
    }

    if (token.startsWith('gho_') || token.startsWith('ghu_') || token.startsWith('ghs_')) {
        return {
            id: 'token',
            label: 'Token format',
            state: 'warn',
            detail: `This looks like an OAuth or app token ${shape}, not a personal access token. Fine-grained PATs start with github_pat_.`,
        };
    }

    return {
        id: 'token',
        label: 'Token format',
        state: 'warn',
        detail: `Unrecognised prefix ${shape}. Continuing — the next check asks GitHub directly.`,
    };
};

const guarded = async (id: string, label: string, run: () => Promise<string>): Promise<CheckResult> => {
    try {
        const detail = await run();
        logSuccess(`Check passed: ${label}`, detail);
        return { id, label, state: 'ok', detail };
    } catch (error) {
        const detail = failureDetail(error);
        logError(`Check failed: ${label}`, detail);
        return { id, label, state: 'fail', detail };
    }
};

const checkFile = async (token: string, path: string): Promise<CheckResult> => {
    try {
        const file = await readFile(token, path);
        const detail = `${file.text.length} characters, sha ${file.sha.slice(0, 7)}.`;
        logSuccess(`Check passed: ${path}`, detail);
        return { id: `file:${path}`, label: path, state: 'ok', detail };
    } catch (error) {
        const missing = path === PATHS.profile && isGitHubFailure(error) && error.status === 404;

        if (missing) {
            const detail = 'Missing on this branch — the editor uses the bundled copy and creates the file when you save.';
            logWarn(`Check warning: ${path}`, detail);
            return { id: `file:${path}`, label: path, state: 'warn', detail };
        }

        const detail = failureDetail(error);
        logError(`Check failed: ${path}`, detail);
        return { id: `file:${path}`, label: path, state: 'fail', detail };
    }
};

export const runDiagnostics = async (token: string): Promise<CheckResult[]> => {
    const results: CheckResult[] = [tokenCheck(token)];
    logInfo('Connection check started', `${GITHUB.owner}/${GITHUB.repo}@${GITHUB.branch}`);

    results.push(
        await guarded('user', 'Sign-in', async () => {
            const user = await getUser(token);
            return `Signed in as ${user.login}.`;
        })
    );

    if (results[results.length - 1].state === 'fail') {
        logWarn('Stopped after sign-in', 'The remaining checks need a token GitHub accepts.');
        return results;
    }

    results.push(
        await guarded('repo', 'Repository', async () => {
            const repo = await getRepo(token);

            if (repo.permissions?.push === false) {
                throw new Error(
                    `The token can read ${repo.full_name} but not write to it: it needs "Contents: Read and write".`
                );
            }

            const writable = repo.permissions?.push === undefined ? '' : ', write access confirmed';
            return `${repo.full_name}${repo.private ? ' (private)' : ''}, default branch ${repo.default_branch}${writable}.`;
        })
    );

    results.push(
        await guarded('branch', 'Branch', async () => {
            const branch = await getBranch(token);
            return `Branch ${branch.name} is at ${branch.commit.sha.slice(0, 7)}.`;
        })
    );

    const files = [
        PATHS.formations,
        PATHS.projects,
        PATHS.tags,
        PATHS.profile,
        PATHS.locales.en,
        PATHS.locales.fr,
        PATHS.locales.de,
    ];

    for (const path of files) results.push(await checkFile(token, path));

    const failed = results.filter((result) => result.state === 'fail').length;

    if (failed === 0) logSuccess('Connection check finished', 'Everything the editor needs is reachable.');
    else logError('Connection check finished', `${failed} check${failed === 1 ? '' : 's'} failed.`);

    return results;
};
