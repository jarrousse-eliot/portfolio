export type Post = {
    /** File name without the extension: content/blog/<slug>.md */
    slug: string;
    title: string;
    /** ISO date, YYYY-MM-DD. */
    date: string;
    summary: string;
    /** Markdown. */
    body: string;
};

/** Every Markdown file of the blog, bundled at build time. */
const FILES = import.meta.glob('/content/blog/*.md', {
    eager: true,
    query: '?raw',
    import: 'default',
}) as Record<string, string>;

export const slugFromPath = (path: string): string =>
    (path.split('/').pop() ?? path).replace(/\.md$/i, '');

const FRONT_MATTER = /^---\n([\s\S]*?)\n---\n?/;
const FIELD = /^([A-Za-z_]+)\s*:\s*(.*)$/;

/** Reads the optional `--- title/date/summary ---` block; everything after it is the Markdown body. */
export const parsePost = (raw: string, slug: string): Post => {
    const text = raw.replace(/\r\n/g, '\n');
    const match = FRONT_MATTER.exec(text);

    if (!match) return { slug, title: slug, date: '', summary: '', body: text.trim() };

    const fields: Record<string, string> = {};

    for (const line of match[1].split('\n')) {
        const entry = FIELD.exec(line);
        if (!entry) continue;

        const raw_value = entry[2].trim();
        fields[entry[1]] = raw_value.startsWith('"') && raw_value.endsWith('"')
            ? ((): string => {
                  try {
                      return JSON.parse(raw_value) as string;
                  } catch {
                      return raw_value.slice(1, -1);
                  }
              })()
            : raw_value;
    }

    return {
        slug,
        title: fields.title ?? slug,
        date: fields.date ?? '',
        summary: fields.summary ?? '',
        body: text.slice(match[0].length).trim(),
    };
};

/** Front matter values are written as JSON strings so a title with a colon or quotes survives the round trip. */
export const toMarkdown = (post: Post): string =>
    [
        '---',
        `title: ${JSON.stringify(post.title)}`,
        `date: ${post.date.trim() || new Date().toISOString().slice(0, 10)}`,
        `summary: ${JSON.stringify(post.summary)}`,
        '---',
        '',
        post.body.trim(),
        '',
    ].join('\n');

export const posts: Post[] = Object.entries(FILES).map(([path, raw]) => parsePost(raw, slugFromPath(path)));

/** Newest first, without touching the order stored on disk. */
export const postsByDate: Post[] = [...posts].sort((a, b) => (b.date ?? '').localeCompare(a.date ?? ''));

/** `2026-11-02` → `2 November 2026` in the visitor's language; the raw value if the date is unreadable. */
export const formatPostDate = (date: string, language: string): string => {
    const parsed = new Date(`${date}T00:00:00`);
    if (!date || Number.isNaN(parsed.getTime())) return date;

    return parsed.toLocaleDateString(language, { year: 'numeric', month: 'long', day: 'numeric' });
};
