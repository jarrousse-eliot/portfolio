const readEnv = (name: string, fallback: string): string => {
    const value = import.meta.env[name] as string | undefined;
    return value && value.trim() ? value.trim() : fallback;
};

export const GITHUB = {
    owner: readEnv('VITE_GITHUB_OWNER', 'jarrousse-eliot'),
    repo: readEnv('VITE_GITHUB_REPO', 'portfolio'),
    branch: readEnv('VITE_GITHUB_BRANCH', 'main'),
};

/** Page where a fine-grained token with "Contents: Read and write" is created. */
export const TOKEN_URL = 'https://github.com/settings/personal-access-tokens/new';
