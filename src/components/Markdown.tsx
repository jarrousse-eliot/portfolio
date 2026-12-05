import type { FunctionComponent, ReactNode } from 'react';
import CodeBlock from './CodeBlock';
import { resolveAsset } from '../data/assets';

/**
 * A small Markdown renderer: headings, paragraphs, lists, quotes, fenced code, rules,
 * plus inline code, emphasis, links and images. It builds React elements instead of
 * HTML, so nothing in an article can inject markup into the page.
 */

const INLINE =
    /(!\[([^\]]*)\]\(([^)\s]+)\))|(\[([^\]]+)\]\(([^)\s]+)\))|(`([^`]+)`)|(\*\*([^*]+)\*\*)|(\*([^*]+)\*|_([^_]+)_)/g;

const renderInline = (text: string, keyPrefix: string): ReactNode[] => {
    const nodes: ReactNode[] = [];
    let lastIndex = 0;
    let index = 0;
    let match: RegExpExecArray | null = null;

    INLINE.lastIndex = 0;

    while ((match = INLINE.exec(text)) !== null) {
        if (match.index > lastIndex) nodes.push(text.slice(lastIndex, match.index));

        const key = `${keyPrefix}-${index}`;
        index += 1;

        if (match[1]) {
            nodes.push(<img key={key} src={resolveAsset(match[3])} alt={match[2]} loading="lazy"/>);
        } else if (match[4]) {
            const external = /^https?:/i.test(match[6]);
            nodes.push(
                <a
                    key={key}
                    href={match[6]}
                    {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                >
                    {match[5]}
                </a>
            );
        } else if (match[7]) {
            nodes.push(<code key={key}>{match[8]}</code>);
        } else if (match[9]) {
            nodes.push(<strong key={key}>{match[10]}</strong>);
        } else {
            // Group 11 is the whole match, 12 the *asterisk* form, 13 the _underscore_ form.
            nodes.push(<em key={key}>{match[12] ?? match[13]}</em>);
        }

        lastIndex = match.index + match[0].length;
    }

    if (lastIndex < text.length) nodes.push(text.slice(lastIndex));

    return nodes;
};

// Opening fence: ``` or ```bash. The closing fence is bare, so a ```python line inside a block
// cannot end it early.
const FENCE = /^```\s*([A-Za-z0-9_+.#-]*)\s*$/;
const FENCE_CLOSE = /^```\s*$/;
const HEADING = /^(#{1,6})\s+(.*)$/;
const RULE = /^(-{3,}|\*{3,}|_{3,})$/;
const QUOTE = /^>\s?/;
const BULLET = /^[-*+]\s+(.*)$/;
const ORDERED = /^\d+[.)]\s+(.*)$/;

const isBlockStart = (line: string): boolean =>
    FENCE.test(line.trim()) || HEADING.test(line) || RULE.test(line.trim()) || QUOTE.test(line) || BULLET.test(line) || ORDERED.test(line);

const Markdown: FunctionComponent<{ text: string; idPrefix?: string }> = ({ text, idPrefix = 'md' }) => {
    const lines = text.replace(/\r\n/g, '\n').split('\n');
    const blocks: ReactNode[] = [];
    let position = 0;
    let key = 0;

    while (position < lines.length) {
        const line = lines[position];

        if (!line.trim()) {
            position += 1;
            continue;
        }

        const fence = FENCE.exec(line.trim());
        if (fence) {
            const language = fence[1];
            const code: string[] = [];
            position += 1;
            while (position < lines.length && !FENCE_CLOSE.test(lines[position].trim())) {
                code.push(lines[position]);
                position += 1;
            }
            position += 1;
            blocks.push(<CodeBlock key={key} code={code.join('\n')} language={language}/>);
            key += 1;
            continue;
        }

        const heading = HEADING.exec(line);
        if (heading) {
            // The page already has its h1 (the article title), so an article heading starts at h2
            // and "## " stays an h2 rather than skipping a level.
            const Tag = `h${Math.max(heading[1].length, 2)}` as 'h2' | 'h3' | 'h4' | 'h5' | 'h6';
            blocks.push(<Tag key={key}>{renderInline(heading[2], `${idPrefix}-h${key}`)}</Tag>);
            key += 1;
            position += 1;
            continue;
        }

        if (RULE.test(line.trim())) {
            blocks.push(<hr key={key}/>);
            key += 1;
            position += 1;
            continue;
        }

        if (QUOTE.test(line)) {
            const quoted: string[] = [];
            while (position < lines.length && QUOTE.test(lines[position])) {
                quoted.push(lines[position].replace(QUOTE, ''));
                position += 1;
            }
            blocks.push(
                <blockquote key={key}>
                    <p>{renderInline(quoted.join(' '), `${idPrefix}-q${key}`)}</p>
                </blockquote>
            );
            key += 1;
            continue;
        }

        const bullet = BULLET.exec(line);
        if (bullet) {
            const items: string[] = [];
            let item: RegExpExecArray | null = bullet;
            while (item) {
                items.push(item[1]);
                position += 1;
                item = position < lines.length ? BULLET.exec(lines[position]) : null;
            }
            blocks.push(
                <ul key={key}>
                    {items.map((entry, index) => (
                        <li key={index}>{renderInline(entry, `${idPrefix}-u${key}-${index}`)}</li>
                    ))}
                </ul>
            );
            key += 1;
            continue;
        }

        const ordered = ORDERED.exec(line);
        if (ordered) {
            const items: string[] = [];
            let item: RegExpExecArray | null = ordered;
            while (item) {
                items.push(item[1]);
                position += 1;
                item = position < lines.length ? ORDERED.exec(lines[position]) : null;
            }
            blocks.push(
                <ol key={key}>
                    {items.map((entry, index) => (
                        <li key={index}>{renderInline(entry, `${idPrefix}-o${key}-${index}`)}</li>
                    ))}
                </ol>
            );
            key += 1;
            continue;
        }

        const paragraph: string[] = [];
        while (position < lines.length && lines[position].trim() && !isBlockStart(lines[position])) {
            paragraph.push(lines[position].trim());
            position += 1;
        }

        if (paragraph.length === 0) {
            position += 1;
            continue;
        }

        blocks.push(<p key={key}>{renderInline(paragraph.join(' '), `${idPrefix}-p${key}`)}</p>);
        key += 1;
    }

    return <>{blocks}</>;
};

export default Markdown;
