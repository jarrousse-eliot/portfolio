export type Post = {
    /** Key used in the URL: /#/blog/<slug>. */
    slug: string;
    title: string;
    /** ISO date, YYYY-MM-DD. */
    date: string;
    summary: string;
    /** Plain text. Blank lines start a paragraph, "## " a heading, "- " a list item. */
    body: string;
};

import postJson from './posts.json';

export const posts: Post[] = postJson as Post[];

/** Newest first, without touching the order stored in the file. */
export const postsByDate: Post[] = [...posts].sort((a, b) => (b.date ?? '').localeCompare(a.date ?? ''));

/** `2026-11-02` → `2 November 2026` in the visitor's language; the raw value if the date is unreadable. */
export const formatPostDate = (date: string, language: string): string => {
    const parsed = new Date(`${date}T00:00:00`);
    if (!date || Number.isNaN(parsed.getTime())) return date;

    return parsed.toLocaleDateString(language, { year: 'numeric', month: 'long', day: 'numeric' });
};
