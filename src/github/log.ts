export type LogLevel = 'info' | 'warn' | 'error' | 'success';

export type LogEntry = {
    id: number;
    at: Date;
    level: LogLevel;
    message: string;
    detail?: string;
};

const MAX_ENTRIES = 300;

let entries: LogEntry[] = [];
let nextId = 1;
const listeners = new Set<() => void>();

const notify = () => {
    for (const listener of listeners) listener();
};

const write = (level: LogLevel, message: string, detail?: string) => {
    const entry: LogEntry = { id: nextId, at: new Date(), level, message, detail };
    nextId += 1;
    entries = [...entries.slice(-(MAX_ENTRIES - 1)), entry];

    const line = `[github] ${message}${detail ? ` — ${detail}` : ''}`;
    if (level === 'error') console.error(line);
    else if (level === 'warn') console.warn(line);
    else console.info(line);

    notify();
};

export const logInfo = (message: string, detail?: string) => write('info', message, detail);
export const logWarn = (message: string, detail?: string) => write('warn', message, detail);
export const logError = (message: string, detail?: string) => write('error', message, detail);
export const logSuccess = (message: string, detail?: string) => write('success', message, detail);

export const getLog = (): readonly LogEntry[] => entries;

export const subscribeLog = (listener: () => void): (() => void) => {
    listeners.add(listener);
    return () => {
        listeners.delete(listener);
    };
};

export const clearLog = () => {
    entries = [];
    notify();
};

export const formatLog = (): string =>
    entries
        .map((entry) => `${entry.at.toISOString()} ${entry.level.toUpperCase()} ${entry.message}${entry.detail ? ` — ${entry.detail}` : ''}`)
        .join('\n');

/** Turns anything thrown into a readable one-line message. */
export const describeUnknown = (error: unknown): string => {
    if (error instanceof Error) return `${error.name}: ${error.message}`;
    if (typeof error === 'string') return error;

    try {
        return JSON.stringify(error);
    } catch {
        return String(error);
    }
};
