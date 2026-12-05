import { tokenize } from '../codeSyntax';

/**
 * Colours the article source while it is being written, with the same `code-*` classes and
 * `--code-*` tokens as the published page (src/styles/blog.css, src/styles/admin.css).
 *
 * Markdown needs rules of its own — headings, quotes, fences, inline markup — because the
 * code tokenizer knows nothing about prose. LaTeX reuses the code tokenizer, which already
 * understands `\commands`, `$maths$` and `%` comments, so the editor matches the article.
 */

export type SourceKind =
    | 'plain'
    | 'comment'
    | 'keyword'
    | 'string'
    | 'number'
    | 'function'
    | 'type'
    | 'heading'
    | 'strong'
    | 'emphasis';

export type SourceToken = { text: string; kind: SourceKind };

/** Merges adjacent runs of the same kind, so the view has far fewer spans. */
const add = (tokens: SourceToken[], text: string, kind: SourceKind): void => {
    if (!text) return;

    const last = tokens[tokens.length - 1];
    if (last !== undefined && last.kind === kind) {
        last.text += text;
        return;
    }

    tokens.push({ text, kind });
};

/** Inline Markdown: code, bold, italic, links, images and bare URLs. */
const INLINE =
    /(`[^`\n]*`)|(\*\*[^*\n]+\*\*|__[^_\n]+__)|(\*[^*\n]+\*|_[^_\n]+_)|(!?\[[^\]\n]*\]\([^)\n]*\))|(<(?:https?:\/\/|mailto:)[^>\s]+>)/g;

const inline = (tokens: SourceToken[], text: string): void => {
    let lastIndex = 0;

    for (const match of text.matchAll(INLINE)) {
        const start = match.index ?? 0;
        add(tokens, text.slice(lastIndex, start), 'plain');

        if (match[1]) add(tokens, match[0], 'string');
        else if (match[2]) add(tokens, match[0], 'strong');
        else if (match[3]) add(tokens, match[0], 'emphasis');
        else add(tokens, match[0], 'function');

        lastIndex = start + match[0].length;
    }

    add(tokens, text.slice(lastIndex), 'plain');
};

const FENCE = /^(\s*)(`{3,}|~{3,})(.*)$/;
const FENCE_CLOSE = /^\s*(`{3,}|~{3,})\s*$/;
const HEADING = /^\s{0,3}#{1,6}(?:\s|$)/;
const RULE = /^\s{0,3}([-*_])(?:\s*\1){2,}\s*$/;
const QUOTE = /^(\s{0,3}(?:>\s?)+)([\s\S]*)$/;
const ITEM = /^(\s*(?:[-*+]|\d{1,9}[.)]))(\s+)([\s\S]*)$/;

const markdown = (source: string): SourceToken[] => {
    const tokens: SourceToken[] = [];
    let fence: string | null = null;

    source.split('\n').forEach((line, index) => {
        if (index > 0) add(tokens, '\n', 'plain');

        if (fence !== null) {
            const close = FENCE_CLOSE.exec(line);

            if (close && close[1][0] === fence[0] && close[1].length >= fence.length) {
                fence = null;
                add(tokens, line, 'keyword');
            } else {
                add(tokens, line, 'string');
            }
            return;
        }

        const open = FENCE.exec(line);
        if (open) {
            fence = open[2];
            add(tokens, line, 'keyword');
            return;
        }

        if (line.trim() === '') {
            add(tokens, line, 'plain');
            return;
        }

        if (HEADING.test(line)) {
            add(tokens, line, 'heading');
            return;
        }

        if (RULE.test(line)) {
            add(tokens, line, 'keyword');
            return;
        }

        const quote = QUOTE.exec(line);
        if (quote) {
            add(tokens, quote[1], 'keyword');
            add(tokens, quote[2], 'comment');
            return;
        }

        const item = ITEM.exec(line);
        if (item) {
            add(tokens, item[1], 'keyword');
            add(tokens, item[2], 'plain');
            inline(tokens, item[3]);
            return;
        }

        inline(tokens, line);
    });

    return tokens;
};

const latex = (source: string): SourceToken[] => {
    const tokens: SourceToken[] = [];

    for (const token of tokenize(source, 'latex')) add(tokens, token.text, token.kind ?? 'plain');

    return tokens;
};

export const highlightSource = (source: string, format: 'markdown' | 'latex'): SourceToken[] =>
    format === 'latex' ? latex(source) : markdown(source);
