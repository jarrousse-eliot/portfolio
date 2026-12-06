export type PostFormat = 'markdown' | 'latex';

/** One article, one language: it is listed in that language's blog only. */
export type PostLanguage = 'en' | 'fr' | 'de';

export const POST_LANGUAGES: readonly PostLanguage[] = ['en', 'fr', 'de'];

export const isPostLanguage = (value: string): value is PostLanguage =>
    (POST_LANGUAGES as readonly string[]).includes(value);

/** The language an article is written in; an article without a marker counts as English. */
const readLanguage = (value: string | null | undefined): PostLanguage => {
    const code = (value ?? '').trim().toLowerCase();
    return isPostLanguage(code) ? code : 'en';
};

/** `fr-FR` → `fr`, and any language the blog does not have → `en`. */
export const postLanguage = (uiLanguage: string): PostLanguage => readLanguage(uiLanguage.slice(0, 2));

/** The name of a language in the visitor's language: "French", "français", "Französisch". */
export const languageName = (language: PostLanguage, uiLanguage: string): string => {
    try {
        const name = new Intl.DisplayNames([uiLanguage], { type: 'language' }).of(language);
        return name ? name.charAt(0).toUpperCase() + name.slice(1) : language.toUpperCase();
    } catch {
        return language.toUpperCase();
    }
};

export type Post = {
    /** File name without the extension: content/blog/<slug>.md or .tex */
    slug: string;
    /** Language the article is written in; never translated. */
    lang: PostLanguage;
    title: string;
    /** ISO date, YYYY-MM-DD. */
    date: string;
    summary: string;
    /** Pinned articles are listed before the others, whatever their date. */
    pinned?: boolean;
    /** Markdown source, or LaTeX source for a latex article. */
    body: string;
    format: PostFormat;
};

/** Both extensions are bundled at build time. */
const MARKDOWN_FILES = import.meta.glob('/content/blog/*.md', {
    eager: true,
    query: '?raw',
    import: 'default',
}) as Record<string, string>;

const LATEX_FILES = import.meta.glob('/content/blog/*.tex', {
    eager: true,
    query: '?raw',
    import: 'default',
}) as Record<string, string>;

export const extensionOf = (format: PostFormat): string => (format === 'latex' ? 'tex' : 'md');

export const formatFromPath = (path: string): PostFormat => (/\.tex$/i.test(path) ? 'latex' : 'markdown');

export const slugFromPath = (path: string): string => (path.split('/').pop() ?? path).replace(/\.(md|tex)$/i, '');

const today = (): string => new Date().toISOString().slice(0, 10);

/** Reads `{…}` starting at `start`, honouring nested braces; null when there is no group there. */
export const readBraced = (text: string, start: number): { content: string; end: number } | null => {
    if (text[start] !== '{') return null;

    let depth = 0;

    for (let index = start; index < text.length; index += 1) {
        const character = text[index];

        if (character === '\\') {
            index += 1;
            continue;
        }

        if (character === '{') depth += 1;
        else if (character === '}') {
            depth -= 1;
            if (depth === 0) return { content: text.slice(start + 1, index), end: index + 1 };
        }
    }

    return null;
};

const latexField = (text: string, name: string): string | null => {
    const match = new RegExp(`\\\\${name}\\s*\\{`).exec(text);
    if (!match) return null;

    const braced = readBraced(text, match.index + match[0].length - 1);
    return braced ? braced.content.trim() : null;
};

const parseMarkdown = (raw: string, slug: string): Post => {
    const text = raw.replace(/\r\n/g, '\n');
    const match = /^---\n([\s\S]*?)\n---\n?/.exec(text);

    if (!match) return { slug, lang: 'en', title: slug, date: '', summary: '', body: text.trim(), format: 'markdown' };

    const fields: Record<string, string> = {};

    for (const line of match[1].split('\n')) {
        const entry = /^([A-Za-z_]+)\s*:\s*(.*)$/.exec(line);
        if (!entry) continue;

        const value = entry[2].trim();
        fields[entry[1]] = value.startsWith('"') && value.endsWith('"')
            ? ((): string => {
                  try {
                      return JSON.parse(value) as string;
                  } catch {
                      return value.slice(1, -1);
                  }
              })()
            : value;
    }

    return {
        slug,
        lang: readLanguage(fields.lang),
        title: fields.title ?? slug,
        date: fields.date ?? '',
        summary: fields.summary ?? '',
        ...(fields.pinned === 'true' ? { pinned: true } : {}),
        body: text.slice(match[0].length).trim(),
        format: 'markdown',
    };
};

/** A LaTeX article is an ordinary .tex file: \title, \date, an optional abstract, then the document. */
const parseLatex = (raw: string, slug: string): Post => {
    const text = raw.replace(/\r\n/g, '\n');
    const title = latexField(text, 'title') ?? slug;
    const rawDate = latexField(text, 'date') ?? '';
    const abstract = /\\begin\{abstract\}([\s\S]*?)\\end\{abstract\}/.exec(text);
    const document = /\\begin\{document\}([\s\S]*?)(?:\\end\{document\}|$)/.exec(text);

    const body = (document ? document[1] : text)
        .replace(/\\begin\{abstract\}[\s\S]*?\\end\{abstract\}/g, '')
        .replace(/\\(maketitle|tableofcontents|newpage|clearpage)\b/g, '')
        .trim();

    return {
        slug,
        lang: readLanguage(/^%\s*lang\s*:\s*(\S+)\s*$/im.exec(text)?.[1]),
        title,
        date: rawDate === '\\today' ? today() : rawDate,
        summary: (abstract?.[1] ?? '').trim(),
        ...(/^%\s*pinned\s*:\s*true\s*$/im.test(text) ? { pinned: true } : {}),
        body,
        format: 'latex',
    };
};

export const parsePost = (raw: string, slug: string, format: PostFormat = 'markdown'): Post =>
    format === 'latex' ? parseLatex(raw, slug) : parseMarkdown(raw, slug);

/** Front matter values are written as JSON strings so a title with a colon or quotes survives the round trip. */
export const toMarkdown = (post: Post): string =>
    [
        '---',
        `title: ${JSON.stringify(post.title)}`,
        `date: ${post.date.trim() || today()}`,
        `lang: ${post.lang}`,
        `summary: ${JSON.stringify(post.summary)}`,
        ...(post.pinned ? ['pinned: true'] : []),
        '---',
        '',
        post.body.trim(),
        '',
    ].join('\n');

export const toLatex = (post: Post): string =>
    [
        `\\title{${post.title}}`,
        `\\date{${post.date.trim() || today()}}`,
        `% lang: ${post.lang}`,
        ...(post.pinned ? ['% pinned: true'] : []),
        '\\begin{document}',
        '\\maketitle',
        ...(post.summary.trim() ? ['\\begin{abstract}', post.summary.trim(), '\\end{abstract}'] : []),
        '',
        post.body.trim(),
        '',
        '\\end{document}',
        '',
    ].join('\n');

export const toSource = (post: Post): string => (post.format === 'latex' ? toLatex(post) : toMarkdown(post));

export const posts: Post[] = [
    ...Object.entries(MARKDOWN_FILES).map(([path, raw]) => parsePost(raw, slugFromPath(path), 'markdown')),
    ...Object.entries(LATEX_FILES).map(([path, raw]) => parsePost(raw, slugFromPath(path), 'latex')),
];

/** How the lists show articles: pinned ones first, then newest first. */
export const postsForList: Post[] = [...posts].sort(
    (a, b) => Number(Boolean(b.pinned)) - Number(Boolean(a.pinned)) || (b.date ?? '').localeCompare(a.date ?? '')
);

/** The articles written in one language, in list order. */
export const postsIn = (language: PostLanguage): Post[] =>
    postsForList.filter((post) => post.lang === language);

/** `2026-11-02` → `2 November 2026` in the visitor's language; the raw value if the date is unreadable. */
export const formatPostDate = (date: string, language: string): string => {
    const parsed = new Date(`${date}T00:00:00`);
    if (!date || Number.isNaN(parsed.getTime())) return date;

    return parsed.toLocaleDateString(language, { year: 'numeric', month: 'long', day: 'numeric' });
};
