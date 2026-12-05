/**
 * Pictures live in public/ and are referenced from the content as a path relative to the site
 * ("blog/shot.png", "images/projects/cover.jpg"). The site is published under a sub-path on
 * GitHub Pages, so the prefix has to come from Vite rather than from the content itself.
 */
export const resolveAsset = (source: string): string => {
    const path = source.trim();

    // Absolute URLs and inline data are already usable as they are.
    if (/^(https?:|data:)/i.test(path)) return path;

    return `${import.meta.env.BASE_URL}${path.replace(/^\.?\//, '')}`;
};
