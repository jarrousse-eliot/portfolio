import { GITHUB } from './config';
import { gitHubFailure, isGitHubFailure, listDir, readFile } from './client';
import type { DirEntry } from './client';
import { describeUnknown, logError, logInfo, logSuccess, logWarn } from './log';
import { experience as bundledExperience } from '../data/experience';
import type { Experience } from '../data/experience';
import { degrees as bundledDegrees } from '../data/formations';
import type { Degree, Formation } from '../data/formations';
import type { Project, TagFile } from '../data/projects';
import { extensionOf, formatFromPath, parsePost, slugFromPath, toSource } from '../data/posts';
import type { Post } from '../data/posts';
import { profile as bundledProfile } from '../data/profile';
import type { Profile } from '../data/profile';

export const LANGUAGES = ['en', 'fr', 'de'] as const;
export type Language = (typeof LANGUAGES)[number];

export type ProjectText = { name: string; description: string };
export type ProjectLocale = Record<string, ProjectText>;

/** A locale file: a text, or a group of them (`home.see_projects`). */
export type CopyTree = { [key: string]: string | CopyTree };

export type Draft = {
    /** `src/data/degrees.json`: the degree list formations choose from, wording included. */
    degrees: Degree[];
    formations: Formation[];
    experience: Experience[];
    projects: Project[];
    posts: Post[];
    tags: TagFile;
    profile: Profile;
    locales: Record<Language, ProjectLocale>;
    /** `src/locales/<language>/common.json`: the wording of the site itself. */
    copy: Record<Language, CopyTree>;
    /** `src/locales/<language>/tags.json`: the label, type and category shown for a skill. */
    tagLabels: Record<Language, CopyTree>;
};

export type LoadedContent = {
    draft: Draft;
    shas: Record<string, string>;
    /** Spaces per file, so a rewritten file keeps the diff to the texts that changed. */
    indents: Record<string, number>;
    /** Files absent from the branch; the first save creates them. */
    created: string[];
};

export const PATHS = {
    degrees: 'src/data/degrees.json',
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
    copy: {
        en: 'src/locales/en/common.json',
        fr: 'src/locales/fr/common.json',
        de: 'src/locales/de/common.json',
    } as Record<Language, string>,
    tagLabels: {
        en: 'src/locales/en/tags.json',
        fr: 'src/locales/fr/tags.json',
        de: 'src/locales/de/tags.json',
    } as Record<Language, string>,
    /** One file per article: Markdown (.md) or LaTeX (.tex). */
    postsDir: 'content/blog',
} as const;

export const postPath = (slug: string, format: Post['format']): string => `${PATHS.postsDir}/${slug}.${extensionOf(format)}`;

/** The indentation the file was written with; four spaces when none is found. */
const indentOf = (text: string): number => {
    const match = /\n([ \t]+)"/.exec(text);
    if (!match || match[1].includes('\t')) return 4;
    return match[1].length;
};

const readSection = async <T>(token: string, path: string): Promise<{ sha: string; value: T; indent: number }> => {
    const file = await readFile(token, path);

    try {
        const value = JSON.parse(file.text) as T;
        logInfo(`Loaded ${path}`, `${file.text.length} characters`);
        return { sha: file.sha, value, indent: indentOf(file.text) };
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

    const [formations, projects, tags, en, fr, de, commonEn, commonFr, commonDe, labelsEn, labelsFr, labelsDe, articles] =
        await Promise.all([
            readSection<Formation[]>(token, PATHS.formations),
            readSection<Project[]>(token, PATHS.projects),
            readSection<TagFile>(token, PATHS.tags),
            readSection<ProjectLocale>(token, PATHS.locales.en),
            readSection<ProjectLocale>(token, PATHS.locales.fr),
            readSection<ProjectLocale>(token, PATHS.locales.de),
            readSection<CopyTree>(token, PATHS.copy.en),
            readSection<CopyTree>(token, PATHS.copy.fr),
            readSection<CopyTree>(token, PATHS.copy.de),
            readSection<CopyTree>(token, PATHS.tagLabels.en),
            readSection<CopyTree>(token, PATHS.tagLabels.fr),
            readSection<CopyTree>(token, PATHS.tagLabels.de),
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

    let degreeList: { sha?: string; value: Degree[]; indent?: number };

    try {
        degreeList = await readSection<Degree[]>(token, PATHS.degrees);
    } catch (error) {
        if (!isGitHubFailure(error) || error.status !== 404) throw error;

        logWarn(
            `${PATHS.degrees} does not exist on ${GITHUB.branch}`,
            'Using the degree list bundled with the site; the first save creates the file.'
        );
        degreeList = { value: structuredClone(bundledDegrees), indent: 4 };
        created.push(PATHS.degrees);
    }

    const draft: Draft = {
        degrees: degreeList.value,
        formations: formations.value,
        experience: work.value,
        projects: projects.value,
        posts: articles.posts,
        tags: tags.value,
        profile: profile.value,
        locales: { en: en.value, fr: fr.value, de: de.value },
        copy: { en: commonEn.value, fr: commonFr.value, de: commonDe.value },
        tagLabels: { en: labelsEn.value, fr: labelsFr.value, de: labelsDe.value },
    };

    const shas: Record<string, string> = {
        [PATHS.formations]: formations.sha,
        [PATHS.projects]: projects.sha,
        [PATHS.tags]: tags.sha,
        [PATHS.locales.en]: en.sha,
        [PATHS.locales.fr]: fr.sha,
        [PATHS.locales.de]: de.sha,
        [PATHS.copy.en]: commonEn.sha,
        [PATHS.copy.fr]: commonFr.sha,
        [PATHS.copy.de]: commonDe.sha,
        [PATHS.tagLabels.en]: labelsEn.sha,
        [PATHS.tagLabels.fr]: labelsFr.sha,
        [PATHS.tagLabels.de]: labelsDe.sha,
        ...articles.shas,
    };

    const indents: Record<string, number> = {
        [PATHS.degrees]: degreeList.indent ?? 4,
        [PATHS.formations]: formations.indent,
        [PATHS.projects]: projects.indent,
        [PATHS.tags]: tags.indent,
        [PATHS.locales.en]: en.indent,
        [PATHS.locales.fr]: fr.indent,
        [PATHS.locales.de]: de.indent,
        [PATHS.copy.en]: commonEn.indent,
        [PATHS.copy.fr]: commonFr.indent,
        [PATHS.copy.de]: commonDe.indent,
        [PATHS.tagLabels.en]: labelsEn.indent,
        [PATHS.tagLabels.fr]: labelsFr.indent,
        [PATHS.tagLabels.de]: labelsDe.indent,
    };

    if (profile.sha) shas[PATHS.profile] = profile.sha;
    if (work.sha) shas[PATHS.experience] = work.sha;
    if (degreeList.sha) shas[PATHS.degrees] = degreeList.sha;

    logSuccess('Site content loaded', created.length > 0 ? `Missing: ${created.join(', ')}` : undefined);

    return { draft, shas, indents, created };
};

export const serialise = (value: unknown, indent = 4): string => `${JSON.stringify(value, null, indent)}\n`;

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

    compare(PATHS.degrees, draft.degrees, base.degrees);
    compare(PATHS.formations, draft.formations, base.formations);
    compare(PATHS.experience, draft.experience, base.experience);
    compare(PATHS.projects, draft.projects, base.projects);
    compare(PATHS.tags, draft.tags, base.tags);
    compare(PATHS.profile, draft.profile, base.profile);

    for (const language of LANGUAGES) {
        compare(PATHS.locales[language], draft.locales[language], base.locales[language]);
        compare(PATHS.copy[language], draft.copy[language], base.copy[language]);
        compare(PATHS.tagLabels[language], draft.tagLabels[language], base.tagLabels[language]);
    }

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
