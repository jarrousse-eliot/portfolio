import { describeUnknown, logWarn } from './log';

const TOKEN_KEY = 'portfolio.github.token';

/** Tokens are pasted with stray spaces, newlines or invisible characters; keep only the token itself. */
export const cleanToken = (value: string): string => value.replace(/[\s\u200b-\u200d\ufeff]/g, '');

/**
 * The token lives in sessionStorage so it disappears with the tab, unless the
 * user asked to be remembered on this device (then localStorage is used too).
 */
export const loadToken = (): string | null => {
    try {
        const stored = window.sessionStorage.getItem(TOKEN_KEY) ?? window.localStorage.getItem(TOKEN_KEY);
        return stored ? cleanToken(stored) : null;
    } catch (error) {
        logWarn('This browser refused to read the saved token', describeUnknown(error));
        return null;
    }
};

export const saveToken = (token: string, remember: boolean) => {
    const value = cleanToken(token);

    try {
        window.sessionStorage.setItem(TOKEN_KEY, value);
        if (remember) window.localStorage.setItem(TOKEN_KEY, value);
        else window.localStorage.removeItem(TOKEN_KEY);
    } catch (error) {
        logWarn('This browser refused to store the token', `${describeUnknown(error)} — it is kept for this page only.`);
    }
};

export const clearToken = () => {
    try {
        window.sessionStorage.removeItem(TOKEN_KEY);
        window.localStorage.removeItem(TOKEN_KEY);
    } catch (error) {
        logWarn('This browser refused to clear the saved token', describeUnknown(error));
    }
};
