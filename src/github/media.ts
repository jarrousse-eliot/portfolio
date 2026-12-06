import { isGitHubFailure, listDirEntries } from './client';
import type { Draft } from './content';

const PICTURE = /\.(png|jpe?g|webp|gif|svg|avif)$/i;

/** Nesting depth walked under `public/`; the site keeps pictures two folders deep at most. */
const FOLDER_LIMIT = 3;

/**
 * Every picture in the repository under `public/`, as a path relative to the site root
 * ("images/logos/edf.png"), which is how the content refers to it.
 */
export const listMedia = async (token: string): Promise<string[]> => {
    const found: string[] = [];

    const walk = async (folder: string, depth: number): Promise<void> => {
        let entries;

        try {
            entries = await listDirEntries(token, folder);
        } catch (error) {
            // A site without public/blog or public/images simply has nothing to list.
            if (isGitHubFailure(error) && error.status === 404) return;
            throw error;
        }

        for (const entry of entries) {
            if (entry.type === 'dir') {
                if (depth < FOLDER_LIMIT) await walk(entry.path, depth + 1);
            } else if (PICTURE.test(entry.name)) {
                found.push(entry.path.replace(/^public\//, ''));
            }
        }
    };

    await walk('public', 0);

    return [...new Set(found)].sort((a, b) => a.localeCompare(b));
};

/** A picture reference as a path under `public/`; null for an external or inline picture. */
export const mediaPath = (reference?: string): string | null => {
    const path = reference?.trim();
    if (!path || /^(https?:|data:)/i.test(path)) return null;

    return path
        .replace(/[?#].*$/, '')
        .replace(/^\.?\//, '')
        .replace(/^public\//, '');
};

const markdownPictures = (body: string): string[] =>
    [...body.matchAll(/!\[[^\]]*\]\(\s*([^)\s]+)/g)].map((match) => match[1]);

const latexPictures = (body: string): string[] =>
    [...body.matchAll(/\\includegraphics(?:\[[^\]]*\])?\{([^}]+)\}/g)].map((match) => match[1]);

/** Pictures the site's own shell points at, so they are never reported as unused. */
const SITE_PICTURES = ['logo.svg'];

/** Every picture the draft points at: covers, logos and the pictures inside articles. */
export const usedMedia = (draft: Draft): string[] => {
    const references = [
        ...SITE_PICTURES,
        ...draft.projects.map((project) => project.image),
        ...draft.experience.map((item) => item.logo),
        ...draft.formations.map((item) => item.logo),
        ...draft.posts.flatMap((post) =>
            post.format === 'latex' ? latexPictures(post.body) : markdownPictures(post.body)
        ),
    ];

    return references
        .map((reference) => mediaPath(reference))
        .filter((path): path is string => Boolean(path));
};

/** The pictures in the repository that no entry or article points at any more. */
export const unusedMedia = (media: string[], draft: Draft): string[] => {
    const used = new Set(usedMedia(draft));
    return media.filter((path) => !used.has(path));
};
