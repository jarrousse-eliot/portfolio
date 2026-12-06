import { LANGUAGES } from '../../github/content';
import type { CopyTree, Language } from '../../github/content';

/** Every text of the tree as a dotted path (`home.see_projects`), in file order. */
export const leafPaths = (tree: CopyTree, prefix: string[] = []): string[] =>
    Object.entries(tree).flatMap(([key, value]) =>
        typeof value === 'string' ? [[...prefix, key].join('.')] : leafPaths(value, [...prefix, key])
    );

export const readLeaf = (tree: CopyTree, path: string): string | undefined => {
    let node: string | CopyTree | undefined = tree;

    for (const key of path.split('.')) {
        if (!node || typeof node === 'string') return undefined;
        node = node[key];
    }

    return typeof node === 'string' ? node : undefined;
};

/** Answers a new tree: the text at `path` replaced, with every other key kept as it was. */
export const writeLeaf = (tree: CopyTree, path: string, value: string): CopyTree => {
    const [head, ...rest] = path.split('.');
    if (rest.length === 0) return { ...tree, [head]: value };

    const child = tree[head];
    return { ...tree, [head]: writeLeaf(child && typeof child !== 'string' ? child : {}, rest.join('.'), value) };
};

/** Answers a new tree without `path`: an empty translation falls back to the English text. */
export const deleteLeaf = (tree: CopyTree, path: string): CopyTree => {
    const [head, ...rest] = path.split('.');
    const next = { ...tree };

    if (rest.length === 0) {
        delete next[head];
        return next;
    }

    const child = next[head];
    if (!child || typeof child === 'string') return tree;

    next[head] = deleteLeaf(child, rest.join('.'));
    return next;
};

/** The paths of `required` with no text in this language. */
export const missingPaths = (tree: CopyTree, required: string[]): string[] =>
    required.filter((path) => !(readLeaf(tree, path) ?? '').trim());

export const missingLanguages = (trees: Record<Language, CopyTree>, required: string[]): Language[] =>
    LANGUAGES.filter((language) => missingPaths(trees[language], required).length > 0);

const humanise = (segment: string) =>
    segment.replace(/_/g, ' ').replace(/^./, (letter) => letter.toUpperCase());

/** `home.see_projects` → section `home`, field `See projects`; a key without a dot sits in `General`. */
export const splitPath = (path: string): { group: string; label: string } => {
    const [group, ...rest] = path.split('.');
    return rest.length === 0 ? { group: '', label: humanise(group) } : { group, label: humanise(rest.join('.')) };
};

export const groupTitle = (group: string) => (group === '' ? 'General' : humanise(group));

export const groupPaths = (paths: string[]): { group: string; paths: string[] }[] => {
    const groups = new Map<string, string[]>();

    for (const path of paths) {
        const { group } = splitPath(path);
        groups.set(group, [...(groups.get(group) ?? []), path]);
    }

    return [...groups].map(([group, entries]) => ({ group, paths: entries }));
};
