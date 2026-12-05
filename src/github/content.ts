import { GITHUB } from './config';
import { gitHubFailure, isGitHubFailure, listDir, readFile } from './client';
import type { DirEntry } from './client';
import { describeUnknown, logError, logInfo, logSuccess, logWarn } from './log';
import { experience as bundledExperience } from '../data/experience';
import type { Experience } from '../data/experience';
import type { Formation } from '../data/formations';
import type { Project, TagFile } from '../data/projects';
import { extensionOf, formatFromPath, parsePost, slugFromPath, toSource } from '../data/posts';
import type { Post } from '../data/posts';
import { profile as bundledProfile } from '../data/profile';
import type { Profile } from '../data/profile';

export const LANGUAGES = ['en', 'fr', 'de'] as const;
export type Language = (typeof LANGUAGES)[number];

export type ProjectText = { name: string; description: string };
export type ProjectLocale = Record<string, ProjectText>;

export type Draft = {
    formations: Formation[];
    experience: Experience[];
    projects: Project[];
    posts: Post[];
    tags: TagFile;
    profile: Profile;
    locales: Record<Language, ProjectLocale>;
};

export type LoadedContent = {
    draft: Draft;
    shas: Record<string, string>;
    /** Files absent from the branch; the first save creates them. */
    created: string[];
};

export const PATHS = {
    formations: 'src/data/formations.json',
    experience: 'src/data/experience.json',
    projects: 'src/data/projects.json',
    tags: 'src/data/tags.json',
    profile: 'src/data/profile.json',
    locales: {
        en: 'src/locales/en/projects.json',
        fr: 'src/locales/fr/projects.json',
        de: 'src/locales/de/projects.json',
    } as Record<Language, string>,
    /** One file per article: Markdown (.md) or LaTeX (.tex). */
    postsDir: 'content/blog',
} as const;

export const postPath = (slug: string, format: Post['format']): string => `${PATHS.postsDir}/${slug}.${extensionOf(format)}`;

const readSection = async <T>(token: string, path: string): Promise<{ sha: string; value: T }> => {
    const file = await readFile(token, path);

    try {
        const value = JSON.parse(file.text) as T;
        logInfo(`Loaded ${path}`, `${file.text.length} characters`);
        return { sha: file.sha, value };
    } catch (error) {
        logError(`${path} is not valid JSON`, describeUnknown(error));
        throw gitHubFailure(`${path} on ${GITHUB.branch} is not valid JSON, so the editor cannot load it.`, 422, {
            path,
            hint: 'Fix the syntax in the repository (a build would fail too), then press "Reload from GitHub".',
        });
    }
};

/** Reads every .md and .tex file of content/blog; a missing folder simply means no articles yet. */
const readPosts = async (token: string): Promise<{ posts: Post[]; shas: Record<string, string> }> => {
    let entries: DirEntry[];

    try {
        entries = await listDir(token, PATHS.postsDir);
    } catch (error) {
        if (isGitHubFailure(error) && error.status === 404) {
            logWarn(`${PATHS.postsDir} does not exist on ${GITHUB.branch}`, 'The blog starts empty; the first save creates the folder.');
            return { posts: [], shas: {} };
        }

        throw error;
    }

    const shas: Record<string, string> = {};
    const files = entries.filter((entry) => /\.(md|tex)$/i.test(entry.name));

    const posts = await Promise.all(
        files.map(async (entry) => {
            const file = await readFile(token, entry.path);
            shas[entry.path] = file.sha;
            return parsePost(file.text, slugFromPath(entry.path), formatFromPath(entry.path));
        })
    );

    logInfo(`Loaded ${PATHS.postsDir}`, `${posts.length} article${posts.length === 1 ? '' : 's'}`);
    return { posts, shas };
};

export const loadContent = async (token: string): Promise<LoadedContent> => {
    logInfo(`Reading the site content from ${GITHUB.owner}/${GITHUB.repo}@${GITHUB.branch}`);

    const [formations, projects, tags, en, fr, de, articles] = await Promise.all([
        readSection<Formation[]>(token, PATHS.formations),
        readSection<Project[]>(token, PATHS.projects),
        readSection<TagFile>(token, PATHS.tags),
        readSection<ProjectLocale>(token, PATHS.locales.en),
        readSection<ProjectLocale>(token, PATHS.locales.fr),
        readSection<ProjectLocale>(token, PATHS.locales.de),
        readPosts(token),
    ]);

    const created: string[] = [];
    let profile: { sha?: string; value: Profile };

    try {
        profile = await readSection<Profile>(token, PATHS.profile);
    } catch (error) {
        if (!isGitHubFailure(error) || error.status !== 404) throw error;

        logWarn(
            `${PATHS.profile} does not exist on ${GITHUB.branch}`,
            'Using the copy bundled with the site; the first save creates the file.'
        );
        profile = { value: structuredClone(bundledProfile) };
        created.push(PATHS.profile);
    }

    let work: { sha?: string; value: Experience[] };

    try {
        work = await readSection<Experience[]>(token, PATHS.experience);
    } catch (error) {
        if (!isGitHubFailure(error) || error.status !== 404) throw error;

        logWarn(
            `${PATHS.experience} does not exist on ${GITHUB.branch}`,
            'Using the copy bundled with the site; the first save creates the file.'
        );
        work = { value: structuredClone(bundledExperience) };
        created.push(PATHS.experience);
    }

    const draft: Draft = {
        formations: formations.value,
        experience: work.value,
        projects: projects.value,
        posts: articles.posts,
        tags: tags.value,
        profile: profile.value,
        locales: { en: en.value, fr: fr.value, de: de.value },
    };

    const shas: Record<string, string> = {
        [PATHS.formations]: formations.sha,
        [PATHS.projects]: projects.sha,
        [PATHS.tags]: tags.sha,
        [PATHS.locales.en]: en.sha,
        [PATHS.locales.fr]: fr.sha,
        [PATHS.locales.de]: de.sha,
        ...articles.shas,
    };

    if (profile.sha) shas[PATHS.profile] = profile.sha;
    if (work.sha) shas[PATHS.experience] = work.sha;

    logSuccess('Site content loaded', created.length > 0 ? `Missing: ${created.join(', ')}` : undefined);

    return { draft, shas, created };
};

export const serialise = (value: unknown): string => `${JSON.stringify(value, null, 4)}\n`;

/**
 * - json: a whole JSON file to rewrite
 * - markdown: one article file to write (new or updated)
 * - delete: an article file removed from the draft
 */
export type ContentChange =
    | { kind: 'json'; path: string; value: unknown }
    | { kind: 'markdown'; path: string; text: string }
    | { kind: 'delete'; path: string };

export const diffContent = (draft: Draft, base: Draft): ContentChange[] => {
    const changes: ContentChange[] = [];
    const compare = (path: string, value: unknown, original: unknown) => {
        if (JSON.stringify(value) !== JSON.stringify(original)) changes.push({ kind: 'json', path, value });
    };

    compare(PATHS.formations, draft.formations, base.formations);
    compare(PATHS.experience, draft.experience, base.experience);
    compare(PATHS.projects, draft.projects, base.projects);
    compare(PATHS.tags, draft.tags, base.tags);
    compare(PATHS.profile, draft.profile, base.profile);

    for (const language of LANGUAGES) compare(PATHS.locales[language], draft.locales[language], base.locales[language]);

    const original = new Map(base.posts.map((post) => [`${post.slug}.${extensionOf(post.format)}`, post]));

    for (const post of draft.posts) {
        const text = toSource(post);
        const previous = original.get(`${post.slug}.${extensionOf(post.format)}`);
        if (!previous || toSource(previous) !== text) {
            changes.push({ kind: 'markdown', path: postPath(post.slug, post.format), text });
        }
    }

    // A file is removed when its article is deleted, and when an article switches format
    // (the .md file goes away as the .tex file is written).
    const kept = new Set(draft.posts.map((post) => postPath(post.slug, post.format)));
    for (const post of base.posts) {
        const path = postPath(post.slug, post.format);
        if (!kept.has(path)) changes.push({ kind: 'delete', path });
    }

    return changes;
};
