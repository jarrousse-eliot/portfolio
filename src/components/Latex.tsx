import type { CSSProperties, FunctionComponent, ReactNode } from 'react';
import { Fragment } from 'react';
import katex from 'katex';
import 'katex/dist/katex.min.css';
import { readBraced } from '../data/posts';
import { resolveAsset } from '../data/assets';
import CodeBlock from './CodeBlock';

/**
 * Renders a LaTeX article as HTML, for the subset an ordinary article or CV uses: the preamble is
 * skipped, \newcommand helpers are expanded, and sections, lists, tables, links, colours and maths
 * are mapped to HTML. A command with no HTML equivalent is dropped instead of printed, so a reader
 * never sees raw TeX. Maths is typeset by KaTeX.
 */

type Colors = Record<string, string>;
type Macro = { args: number; body: string };

const NAMED_COLORS: Colors = {
    black: '#000000',
    white: '#ffffff',
    gray: '#808080',
    grey: '#808080',
    darkgray: '#555555',
    lightgray: '#e6e6e6',
    red: '#cc0000',
    green: '#007700',
    blue: '#0055cc',
};

const ACCENTS: Record<string, string> = {
    "'": '\u0301',
    '`': '\u0300',
    '^': '\u0302',
    '"': '\u0308',
    '~': '\u0303',
    '=': '\u0304',
    '.': '\u0307',
    c: '\u0327',
    v: '\u030c',
    u: '\u0306',
    H: '\u030b',
    r: '\u030a',
    k: '\u0328',
    d: '\u0323',
};

const DECLARATIONS: Record<string, { style?: CSSProperties; className?: string }> = {
    Huge: { style: { fontSize: '2.6em' } },
    huge: { style: { fontSize: '2.2em' } },
    LARGE: { style: { fontSize: '1.9em' } },
    Large: { style: { fontSize: '1.6em' } },
    large: { style: { fontSize: '1.3em' } },
    normalsize: {},
    small: { style: { fontSize: '0.9em' } },
    footnotesize: { style: { fontSize: '0.82em' } },
    scriptsize: { style: { fontSize: '0.74em' } },
    tiny: { style: { fontSize: '0.68em' } },
    bfseries: { style: { fontWeight: 600 } },
    mdseries: { style: { fontWeight: 400 } },
    itshape: { style: { fontStyle: 'italic' } },
    slshape: { style: { fontStyle: 'italic' } },
    upshape: { style: { fontStyle: 'normal' } },
    scshape: { className: 'latex-small' },
    ttfamily: { style: { fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace' } },
};

const INLINE: Record<string, 'strong' | 'em' | 'code' | 'small' | 'underline'> = {
    textbf: 'strong',
    textit: 'em',
    emph: 'em',
    texttt: 'code',
    textsc: 'small',
    underline: 'underline',
};

/** Layout and spacing commands that have no readable output of their own. */
const DROPPED = new Set([
    'noindent', 'centering', 'raggedright', 'raggedleft', 'par', 'newpage', 'clearpage', 'pagebreak',
    'nopagebreak', 'smallskip', 'medskip', 'bigskip', 'vfill', 'hrule', 'hrulefill', 'maketitle',
    'tableofcontents', 'listoffigures', 'listoftables', 'thispagestyle', 'pagestyle', 'sloppy',
    'fussy', 'protect', 'relax', 'leavevmode', 'selectfont', 'indent', 'null', 'strut', 'hline',
    'toprule', 'midrule', 'bottomrule', 'item', 'and',
]);

const HEADING = /^\\(section|subsection|subsubsection|paragraph)\*?(?:\[[^\]]*\])?/;

const ENVIRONMENT =
    /\\begin\{(itemize|enumerate|description|quote|quotation|center|abstract|equation|displaymath|align\*?|gather\*?|multline\*?|verbatim|lstlisting|tabularx|tabular|table|figure)\}([\s\S]*?)\\end\{\1\}/;

const TABLE_ENVIRONMENTS = new Set(['tabular', 'tabularx']);

const Formula: FunctionComponent<{ tex: string; display?: boolean }> = ({ tex, display = false }) => {
    // KaTeX builds the markup itself (trust: false, so no \href or \htmlClass can be injected),
    // which is the supported way to display maths: the HTML comes from the library, not the article.
    const html = katex.renderToString(tex, {
        displayMode: display,
        throwOnError: false,
        trust: false,
        output: 'html',
    });

    const props = { className: display ? 'math math--display' : 'math', dangerouslySetInnerHTML: { __html: html } };

    return display ? <div {...props}/> : <span {...props}/>;
};

const skipSpace = (text: string, start: number): number => {
    let index = start;
    while (index < text.length && /\s/.test(text[index])) index += 1;
    return index;
};

const readBracket = (text: string, start: number): { content: string; end: number } | null => {
    if (text[start] !== '[') return null;

    let depth = 0;

    for (let index = start; index < text.length; index += 1) {
        const character = text[index];

        if (character === '\\') {
            index += 1;
            continue;
        }

        if (character === '[') depth += 1;
        else if (character === ']') {
            depth -= 1;
            if (depth === 0) return { content: text.slice(start + 1, index), end: index + 1 };
        }
    }

    return null;
};

/** How many `{…}` groups or `[…]` options follow `start`: used to cut a command and its arguments. */
const takeArguments = (text: string, start: number, count: number): number => {
    let index = start;

    while (index < text.length && /[\s*]/.test(text[index])) index += 1;

    for (let taken = 0; taken < count; taken += 1) {
        index = skipSpace(text, index);

        if (text[index] === '{') {
            const braced = readBraced(text, index);
            if (!braced) break;
            index = braced.end;
        } else if (text[index] === '[') {
            const bracket = readBracket(text, index);
            if (!bracket) break;
            index = bracket.end;
        } else break;
    }

    return index;
};

const stripCommand = (text: string, name: string, count: number): string => {
    let result = text;
    let cursor = 0;

    for (let guard = 0; guard < 300; guard += 1) {
        const at = result.indexOf(`\\${name}`, cursor);
        if (at < 0) break;

        if (/[a-zA-Z]/.test(result[at + name.length + 1] ?? '')) {
            cursor = at + name.length + 1;
            continue;
        }

        const end = takeArguments(result, at + name.length + 1, count);
        result = result.slice(0, at) + result.slice(end);
        cursor = at;
    }

    return result;
};

/** \titleformat has five arguments, then an optional style block. */
const stripTitleformat = (text: string): string => {
    let result = text;

    for (let guard = 0; guard < 50; guard += 1) {
        const match = /\\titleformat\*?/.exec(result);
        if (!match) break;

        let cursor = takeArguments(result, match.index + match[0].length, 5);
        const option = readBracket(result, skipSpace(result, cursor));
        if (option) cursor = option.end;
        result = result.slice(0, match.index) + result.slice(cursor);
    }

    return result;
};

const stripLeadingArguments = (text: string, count: number): string => {
    let index = skipSpace(text, 0);

    for (let taken = 0; taken < count; taken += 1) {
        const braced = readBraced(text, index);
        if (braced) {
            index = skipSpace(text, braced.end);
            continue;
        }

        const bracket = readBracket(text, index);
        if (bracket) {
            index = skipSpace(text, bracket.end);
            continue;
        }

        break;
    }

    return text.slice(index);
};

const applyAccent = (mark: string, base: string): string => (base ? (base[0] + mark).normalize('NFC') + base.slice(1) : '');

const cssLength = (value: string): string | undefined => {
    const cleaned = value.trim();
    return /^-?[\d.]+\s*(pt|em|ex|cm|mm|in|px|%|rem|vh|vw)$/.test(cleaned) ? cleaned : undefined;
};

const colorFromSpec = (model: string, spec: string): string | undefined => {
    const kind = model.trim().toLowerCase();
    const numbers = spec.split(',').map((part) => Number(part.trim()));

    if (kind === 'rgb' && numbers.length === 3) return `rgb(${numbers.join(', ')})`;
    if (kind === 'html') return `#${spec.trim()}`;

    if (kind === 'gray' && numbers.length === 1) {
        const percent = Math.round(numbers[0] * 100);
        return `rgb(${percent}%, ${percent}%, ${percent}%)`;
    }

    if (kind === 'cmyk' && numbers.length === 4) {
        const [cyan, magenta, yellow, black] = numbers;
        const channel = (value: number): number => Math.round(255 * (1 - value) * (1 - black));
        return `rgb(${channel(cyan)}, ${channel(magenta)}, ${channel(yellow)})`;
    }

    return /^[a-zA-Z]+$/.test(spec.trim()) ? spec.trim() : undefined;
};

const colorOf = (colors: Colors, name: string): string | undefined => colors[name.trim()] ?? NAMED_COLORS[name.trim()];

/**
 * A LaTeX colour is written for white paper (`\definecolor{darkgray}{RGB}{80,80,80}`), so it
 * cannot be used as it is on the dark theme. The value goes into a custom property and the
 * .latex-colour class decides per theme (see src/styles/blog.css): exactly as written on the
 * light theme, mixed towards the text colour on the dark one.
 */
const colourAttributes = (value: string): { className: string; style: CSSProperties } => ({
    className: 'latex-colour',
    style: { '--latex-colour': value } as CSSProperties,
});

/** Splits on `\\`, keeping the optional `[2pt]` spacing out of the text. Braces protect line breaks. */
const splitLines = (text: string): string[] => {
    const lines: string[] = [];
    let buffer = '';
    let depth = 0;
    let index = 0;

    while (index < text.length) {
        const character = text[index];

        if (character === '\\') {
            const following = text[index + 1];

            if (following === '\\' && depth === 0) {
                lines.push(buffer);
                buffer = '';
                index += 2;
                if (text[index] === '*') index += 1;
                const spacing = readBracket(text, skipSpace(text, index));
                if (spacing) index = spacing.end;
                continue;
            }

            buffer += character + (following ?? '');
            index += 2;
            continue;
        }

        if (character === '{') depth += 1;
        else if (character === '}') depth = Math.max(0, depth - 1);

        buffer += character;
        index += 1;
    }

    lines.push(buffer);
    return lines;
};

const splitCells = (row: string): string[] => {
    const cells: string[] = [];
    let buffer = '';
    let depth = 0;
    let index = 0;

    while (index < row.length) {
        const character = row[index];

        if (character === '\\') {
            buffer += character + (row[index + 1] ?? '');
            index += 2;
            continue;
        }

        if (character === '{') depth += 1;
        else if (character === '}') depth = Math.max(0, depth - 1);

        if (character === '&' && depth === 0) {
            cells.push(buffer);
            buffer = '';
            index += 1;
            continue;
        }

        buffer += character;
        index += 1;
    }

    cells.push(buffer);
    return cells;
};

/** `\entete{…}{…}` and friends: user macros are expanded before anything is rendered. */
const expandMacros = (text: string, macros: Record<string, Macro>, depth = 0): string => {
    if (depth > 12 || !text.includes('\\')) return text;

    let result = '';
    let index = 0;

    while (index < text.length) {
        const character = text[index];

        if (character !== '\\') {
            result += character;
            index += 1;
            continue;
        }

        const match = /^\\([a-zA-Z]+)/.exec(text.slice(index));
        const macro = match ? macros[match[1]] : undefined;

        if (!match || !macro) {
            result += match ? match[0] : character;
            index += match ? match[0].length : 1;
            continue;
        }

        let cursor = index + match[0].length;
        const values: string[] = [];

        for (let taken = 0; taken < macro.args; taken += 1) {
            const braced = readBraced(text, skipSpace(text, cursor));
            if (!braced) break;
            values.push(braced.content);
            cursor = braced.end;
        }

        let body = macro.body;
        values.forEach((value, position) => {
            body = body.split(`#${position + 1}`).join(value);
        });

        result += expandMacros(body, macros, depth + 1);
        index = cursor;
    }

    return result;
};

/** A run of size, weight or colour declarations at the start of a group or line: `\small`, `\color{x}`. */
const readDeclarations = (text: string, colors: Colors): { rest: string; style: CSSProperties; className?: string } => {
    let rest = text;
    const style: CSSProperties = {};
    let className: string | undefined;

    for (let guard = 0; guard < 10; guard += 1) {
        const command = /^\s*\\([a-zA-Z]+)\s*/.exec(rest);
        const declaration = command ? DECLARATIONS[command[1]] : undefined;

        if (command && declaration) {
            Object.assign(style, declaration.style);
            className = declaration.className ?? className;
            rest = rest.slice(command[0].length);
            continue;
        }

        const color = /^\s*\\color\s*\{([^{}]*)\}/.exec(rest);
        if (color) {
            const value = colorOf(colors, color[1]);
            if (value) {
                const themed = colourAttributes(value);
                Object.assign(style, themed.style);
                className = className ? `${className} ${themed.className}` : themed.className;
            }
            rest = rest.slice(color[0].length);
            continue;
        }

        break;
    }

    return { rest, style, className };
};

const prepare = (source: string): { text: string; colors: Colors } => {
    let text = source.replace(/\r\n/g, '\n');
    text = text.replace(/(^|[^\\])%.*$/gm, '$1');

    // \iffalse … \fi is a commented-out block in the source; \iftrue … \fi is kept.
    for (let guard = 0; guard < 50; guard += 1) {
        const start = text.indexOf('\\iffalse');
        if (start < 0) break;

        const end = text.indexOf('\\fi', start);
        if (end < 0) {
            text = text.slice(0, start);
            break;
        }

        text = text.slice(0, start) + text.slice(end + 3);
    }

    text = text.replace(/\\iftrue\b/g, '').replace(/\\fi\b/g, '');

    const colors: Colors = {};
    for (let guard = 0; guard < 100; guard += 1) {
        const match = /\\definecolor\s*\{([^{}]*)\}\s*\{([^{}]*)\}\s*\{([^{}]*)\}/.exec(text);
        if (!match) break;

        const value = colorFromSpec(match[2], match[3]);
        if (value) colors[match[1].trim()] = value;
        text = text.slice(0, match.index) + text.slice(match.index + match[0].length);
    }

    // The body editor receives whole documents, so the preamble is dropped here as well.
    const macros: Record<string, Macro> = {};
    for (let guard = 0; guard < 100; guard += 1) {
        const match = /\\(?:newcommand|renewcommand|providecommand)\s*\{?\s*\\([a-zA-Z]+)\s*\}?/.exec(text);
        if (!match) break;

        let cursor = skipSpace(text, match.index + match[0].length);
        let args = 0;
        const count = readBracket(text, cursor);

        if (count) {
            args = Number(count.content.trim()) || 0;
            cursor = skipSpace(text, count.end);
        }

        const fallback = readBracket(text, cursor);
        if (fallback) cursor = skipSpace(text, fallback.end);

        const body = readBraced(text, cursor);
        if (!body) break;

        macros[match[1]] = { args, body: body.content };
        text = text.slice(0, match.index) + text.slice(body.end);
    }

    text = stripTitleformat(text);
    text = stripCommand(text, 'documentclass', 2);
    text = stripCommand(text, 'usepackage', 2);
    text = stripCommand(text, 'titlespacing', 4);
    text = stripCommand(text, 'setlength', 2);
    text = stripCommand(text, 'setcounter', 2);
    text = stripCommand(text, 'addtotocounter', 2);
    text = stripCommand(text, 'geometry', 1);
    text = stripCommand(text, 'hypersetup', 1);
    text = stripCommand(text, 'graphicspath', 1);
    text = stripCommand(text, 'pagestyle', 1);
    text = stripCommand(text, 'thispagestyle', 1);
    text = stripCommand(text, 'bibliographystyle', 1);
    text = stripCommand(text, 'bibliography', 1);
    text = stripCommand(text, 'addbibresource', 1);
    text = stripCommand(text, 'captionsetup', 1);
    text = stripCommand(text, 'newcolumntype', 2);

    text = text.replace(/\\(begin|end)\s*\{\s*document\s*\}/g, '');
    text = text.replace(/\\(maketitle|tableofcontents|listoffigures|listoftables|newpage|clearpage|pagebreak|nopagebreak|vfill|noindent|centering|raggedright|raggedleft|par)\b/g, '');

    return { text: expandMacros(text, macros), colors };
};

function renderInline(input: string, keyBase: string, colors: Colors): ReactNode[] {
    const nodes: ReactNode[] = [];
    let buffer = '';
    let index = 0;
    let counter = 0;

    const flush = (): void => {
        if (buffer) {
            nodes.push(buffer);
            buffer = '';
        }
    };

    const push = (node: ReactNode): void => {
        flush();
        nodes.push(node);
    };

    const nextKey = (): string => `${keyBase}-${(counter += 1)}`;

    while (index < input.length) {
        const character = input[index];

        if (character === '\\') {
            const following = input[index + 1];

            if (following === '\\') {
                let cursor = index + 2;
                if (input[cursor] === '*') cursor += 1;
                const spacing = readBracket(input, skipSpace(input, cursor));
                if (spacing) cursor = spacing.end;
                push(<br key={nextKey()}/>);
                index = cursor;
                continue;
            }

            if (following === '(' || following === '[') {
                const closer = following === '(' ? '\\)' : '\\]';
                const end = input.indexOf(closer, index + 2);

                if (end > -1) {
                    push(<Formula key={nextKey()} tex={input.slice(index + 2, end)} display={following === '['}/>);
                    index = end + closer.length;
                    continue;
                }
            }

            if (following === ',' || following === ';' || following === ':' || following === '!') {
                if (following === '!') {
                    index += 2;
                    continue;
                }

                buffer += following === ',' ? '\u2009' : following === ';' ? '\u2005' : '\u2004';
                index += 2;
                continue;
            }

            if (following && '&%$#_{}'.includes(following)) {
                buffer += following;
                index += 2;
                continue;
            }

            if (following === ' ') {
                buffer += ' ';
                index += 2;
                continue;
            }

            const accent = following ? ACCENTS[following] : undefined;

            if (accent) {
                const braced = readBraced(input, index + 2);

                if (braced) {
                    buffer += applyAccent(accent, braced.content);
                    index = braced.end;
                    continue;
                }

                const base = input[index + 2];
                // \'e works, but \vspace must not be read as \v + sp…
                if (base && !/\s/.test(base) && !(/[a-zA-Z]/.test(following) && /[a-zA-Z]/.test(base))) {
                    buffer += applyAccent(accent, base);
                    index += 3;
                    continue;
                }
            }

            const command = /^\\([a-zA-Z]+)\*?/.exec(input.slice(index));

            if (command) {
                const name = command[1];
                let cursor = index + command[0].length;

                const argument = (): string | null => {
                    const braced = readBraced(input, skipSpace(input, cursor));
                    if (!braced) return null;
                    cursor = braced.end;
                    return braced.content;
                };

                const element = INLINE[name];

                if (element) {
                    const content = argument();

                    if (content !== null) {
                        const key = nextKey();
                        const children = renderInline(content, `${key}-in`, colors);

                        if (element === 'strong') push(<strong key={key}>{children}</strong>);
                        else if (element === 'em') push(<em key={key}>{children}</em>);
                        else if (element === 'code') push(<code key={key}>{content}</code>);
                        else if (element === 'underline') push(<span key={key} className="latex-underline">{children}</span>);
                        else push(<span key={key} className="latex-small">{children}</span>);

                        index = cursor;
                        continue;
                    }
                }

                if (name === 'href' || name === 'url') {
                    const url = argument();
                    const label = name === 'href' ? argument() : url;

                    if (url !== null) {
                        const external = /^https?:/i.test(url.trim());

                        push(
                            <a
                                key={nextKey()}
                                href={url.trim()}
                                {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                            >
                                {label === null ? url : renderInline(label, `${keyBase}-a${counter}`, colors)}
                            </a>
                        );

                        index = cursor;
                        continue;
                    }
                }

                if (name === 'includegraphics') {
                    // The optional [width=…, height=…] is ignored: the picture fills the column.
                    const options = skipSpace(input, cursor);
                    const close = input[options] === '[' ? input.indexOf(']', options) : -1;
                    if (close !== -1) cursor = close + 1;

                    const path = argument();

                    if (path !== null) {
                        push(<img key={nextKey()} src={resolveAsset(path.trim())} alt="" loading="lazy"/>);
                        index = cursor;
                        continue;
                    }
                }

                if (name === 'textcolor' || name === 'colorbox') {
                    const colorName = argument();
                    const content = argument();

                    if (colorName !== null && content !== null) {
                        const value = colorOf(colors, colorName);
                        const themed = value ? colourAttributes(value) : null;

                        push(
                            <span key={nextKey()} className={themed?.className} style={themed?.style}>
                                {renderInline(content, `${keyBase}-c${counter}`, colors)}
                            </span>
                        );

                        index = cursor;
                        continue;
                    }
                }

                if (name === 'footnote') {
                    const note = argument();

                    if (note !== null) {
                        push(
                            <span key={nextKey()} className="latex-footnote">
                                {renderInline(note, `${keyBase}-fn`, colors)}
                            </span>
                        );

                        index = cursor;
                        continue;
                    }
                }

                if (name === 'ldots' || name === 'dots' || name === 'textellipsis') {
                    buffer += '…';
                    index = cursor;
                    continue;
                }

                if (name === 'LaTeX' || name === 'TeX') {
                    buffer += name;
                    index = cursor;
                    continue;
                }

                if (name === 'today') {
                    buffer += new Date().toLocaleDateString();
                    index = cursor;
                    continue;
                }

                if (name === 'quad' || name === 'qquad' || name === 'enspace') {
                    buffer += name === 'quad' ? '\u2003' : name === 'qquad' ? '\u2003\u2003' : '\u2002';
                    index = cursor;
                    continue;
                }

                if (name === 'hfill' || name === 'hfil' || name === 'dotfill') {
                    push(<span key={nextKey()} className="latex-hfill"/>);
                    index = cursor;
                    continue;
                }

                if (name === 'vspace' || name === 'vskip') {
                    const size = argument();
                    const height = size === null ? undefined : cssLength(size);
                    if (height) push(<span key={nextKey()} className="latex-vspace" style={{ height }}/>);
                    index = cursor;
                    continue;
                }

                if (name === 'hspace') {
                    const size = argument();
                    const width = size === null ? undefined : cssLength(size);

                    if (width) push(<span key={nextKey()} className="latex-hspace" style={{ width }}/>);
                    else buffer += ' ';

                    index = cursor;
                    continue;
                }

                if (name === 'newline' || name === 'linebreak' || name === 'newpage') {
                    push(<br key={nextKey()}/>);
                    index = cursor;
                    continue;
                }

                if (name === 'begin' || name === 'end') {
                    const environment = readBraced(input, skipSpace(input, cursor));
                    index = environment ? environment.end : cursor;
                    continue;
                }

                if (name === 'label' || name === 'index' || name === 'nocite') {
                    const label = readBraced(input, skipSpace(input, cursor));
                    index = label ? label.end : cursor;
                    continue;
                }

                if (name === 'ref') {
                    const label = argument();

                    if (label !== null) {
                        push(<span key={nextKey()} className="latex-ref">{renderInline(label, `${keyBase}-r${counter}`, colors)}</span>);
                        index = cursor;
                        continue;
                    }
                }

                // A declaration mid-line applies from here on: keep the text, drop the switch.
                if (DECLARATIONS[name]) {
                    index = cursor;
                    continue;
                }

                if (DROPPED.has(name)) {
                    index = cursor;
                    continue;
                }

                // An unknown command is usually formatting: keep its argument, never the raw command.
                let probe = skipSpace(input, cursor);
                const option = readBracket(input, probe);
                if (option) probe = skipSpace(input, option.end);

                const braced = readBraced(input, probe);

                if (braced) {
                    push(<Fragment key={nextKey()}>{renderInline(braced.content, `${keyBase}-u${counter}`, colors)}</Fragment>);
                    index = braced.end;
                    continue;
                }

                index = cursor;
                continue;
            }

            buffer += character;
            index += 1;
            continue;
        }

        if (character === '{') {
            const braced = readBraced(input, index);

            if (braced) {
                const { rest, style, className } = readDeclarations(braced.content, colors);
                const key = nextKey();
                const children = renderInline(rest, `${key}-g`, colors);
                const styled = Object.keys(style).length > 0 || className;

                push(
                    styled
                        ? <span key={key} className={className} style={Object.keys(style).length > 0 ? style : undefined}>{children}</span>
                        : <Fragment key={key}>{children}</Fragment>
                );

                index = braced.end;
                continue;
            }

            index += 1;
            continue;
        }

        if (character === '}') {
            index += 1;
            continue;
        }

        if (character === '$') {
            if (input[index + 1] === '$') {
                const end = input.indexOf('$$', index + 2);

                if (end > -1) {
                    push(<Formula key={nextKey()} tex={input.slice(index + 2, end)} display/>);
                    index = end + 2;
                    continue;
                }
            }

            const end = findMathEnd(input, index + 1);

            if (end > -1) {
                push(<Formula key={nextKey()} tex={input.slice(index + 1, end)}/>);
                index = end + 1;
                continue;
            }

            buffer += character;
            index += 1;
            continue;
        }

        if (character === '`' && input[index + 1] === '`') {
            buffer += '“';
            index += 2;
            continue;
        }

        if (character === '`') {
            buffer += '‘';
            index += 1;
            continue;
        }

        if (character === "'" && input[index + 1] === "'") {
            buffer += '”';
            index += 2;
            continue;
        }

        if (character === "'") {
            buffer += '’';
            index += 1;
            continue;
        }

        if (character === '-' && input[index + 1] === '-' && input[index + 2] === '-') {
            buffer += '—';
            index += 3;
            continue;
        }

        if (character === '-' && input[index + 1] === '-') {
            buffer += '–';
            index += 2;
            continue;
        }

        if (character === '~') {
            buffer += '\u00a0';
            index += 1;
            continue;
        }

        buffer += character;
        index += 1;
    }

    flush();
    return nodes;
}

function findMathEnd(input: string, from: number): number {
    for (let index = from; index < input.length; index += 1) {
        if (input[index] === '\\') {
            index += 1;
            continue;
        }

        if (input[index] === '$') return index;
    }

    return -1;
}

function renderHeading(level: string, content: string, key: string, colors: Colors): ReactNode {
    const children = renderInline(content, `${key}-in`, colors);

    if (level === 'section') return <h2 key={key}>{children}</h2>;
    if (level === 'subsection') return <h3 key={key}>{children}</h3>;
    if (level === 'subsubsection') return <h4 key={key}>{children}</h4>;

    return (
        <p key={key}>
            <strong>{children}</strong>
        </p>
    );
}

function renderLine(line: string, key: string, colors: Colors): ReactNode {
    const { rest, style, className } = readDeclarations(line, colors);
    const children = renderInline(rest, `${key}-in`, colors);
    const styled = Object.keys(style).length > 0 || className;

    if (!styled) return <Fragment key={key}>{children}</Fragment>;

    return <span key={key} className={className} style={Object.keys(style).length > 0 ? style : undefined}>{children}</span>;
}

function renderParagraph(text: string, key: string, colors: Colors): ReactNode {
    const lines = splitLines(text).map((line) => line.trim()).filter(Boolean);

    if (!lines.length) return null;

    const children: ReactNode[] = [];

    lines.forEach((line, position) => {
        const nodes = renderLine(line, `${key}-l${position}`, colors);

        // A line with \hfill is laid out as a row, so the two halves sit on either side.
        if (/\\hfill\b/.test(line)) {
            children.push(<span key={`${key}-f${position}`} className="latex-line">{nodes}</span>);
            return;
        }

        if (position > 0 && children.length > 0) children.push(<br key={`${key}-b${position}`}/>);
        children.push(<Fragment key={`${key}-s${position}`}>{nodes}</Fragment>);
    });

    return <p key={key}>{children}</p>;
}

function renderText(text: string, keyBase: string, colors: Colors): ReactNode[] {
    const blocks: ReactNode[] = [];

    text.split(/\n\s*\n/).forEach((chunk, chunkIndex) => {
        let rest = chunk.trim();
        let guard = 0;

        while (rest && guard < 50) {
            guard += 1;
            const heading = HEADING.exec(rest);

            if (heading) {
                const braced = readBraced(rest, skipSpace(rest, heading[0].length));

                if (braced) {
                    blocks.push(renderHeading(heading[1], braced.content, `${keyBase}-h${chunkIndex}-${guard}`, colors));
                    rest = rest.slice(braced.end).trim();
                    continue;
                }
            }

            blocks.push(renderParagraph(rest, `${keyBase}-p${chunkIndex}-${guard}`, colors));
            rest = '';
        }
    });

    return blocks;
}

function renderTable(name: string, body: string, key: string, colors: Colors): ReactNode {
    const cleaned = body.replace(/\\(hline|toprule|midrule|bottomrule|endhead|endfirsthead|endfoot|endlastfoot)\b/g, '');
    const content = stripLeadingArguments(cleaned, name === 'tabularx' ? 2 : 1);
    const rows = splitLines(content).map((row) => row.trim()).filter(Boolean).map(splitCells);

    return (
        <div key={key} className="latex-table-wrap">
            <table className="latex-table">
                <tbody>
                    {rows.map((cells, rowIndex) => (
                        <tr key={rowIndex}>
                            {cells.map((cell, cellIndex) => (
                                <td key={cellIndex}>
                                    {renderInline(cell.replace(/\s+/g, ' ').trim(), `${key}-${rowIndex}-${cellIndex}`, colors)}
                                </td>
                            ))}
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}

function renderEnvironment(name: string, rawBody: string, key: string, colors: Colors): ReactNode {
    if (['equation', 'displaymath', 'align', 'align*', 'gather', 'gather*', 'multline', 'multline*'].includes(name)) {
        return <Formula key={key} tex={rawBody.trim()} display/>;
    }

    if (name === 'verbatim' || name === 'lstlisting') {
        // lstlisting keeps its options in the body: [language=Python, …]
        const options = name === 'lstlisting' ? /^\s*\[([^\]]*)\]/.exec(rawBody) : null;
        const asked = options ? /language\s*=\s*\{?([A-Za-z0-9_+-]+)/i.exec(options[1]) : null;
        const code = (options ? rawBody.slice(options[0].length) : rawBody).replace(/^\n+|\n+$/g, '');

        return <CodeBlock key={key} code={code} language={asked ? asked[1] : 'latex'}/>;
    }

    if (TABLE_ENVIRONMENTS.has(name)) return renderTable(name, rawBody, key, colors);

    if (name === 'quote' || name === 'quotation') {
        return (
            <blockquote key={key}>
                <p>{renderInline(rawBody.trim(), `${key}-q`, colors)}</p>
            </blockquote>
        );
    }

    if (name === 'center') {
        return (
            <div key={key} className="latex-center">
                {renderText(rawBody, `${key}-c`, colors)}
            </div>
        );
    }

    if (name === 'itemize' || name === 'enumerate' || name === 'description') {
        const body = stripLeadingArguments(rawBody, 1);
        const items = body.split(/\\item\b/).slice(1).map((item) => item.trim()).filter(Boolean);

        const children = items.map((item, index) => (
            <li key={index}>
                {/\\begin\{/.test(item)
                    ? renderBlocks(item, `${key}-i${index}`, colors)
                    : renderInline(item, `${key}-i${index}`, colors)}
            </li>
        ));

        return name === 'itemize' || name === 'description' ? <ul key={key}>{children}</ul> : <ol key={key}>{children}</ol>;
    }

    if (name === 'table' || name === 'figure') {
        return (
            <div key={key} className="latex-float">
                {renderBlocks(stripLeadingArguments(rawBody, 1), `${key}-f`, colors)}
            </div>
        );
    }

    // The abstract is shown as the article summary above the body.
    return null;
}

function renderBlocks(text: string, keyBase: string, colors: Colors): ReactNode[] {
    const blocks: ReactNode[] = [];
    let rest = text;
    let guard = 0;

    while (rest.trim() && guard < 200) {
        guard += 1;
        const environment = ENVIRONMENT.exec(rest);

        if (!environment) {
            blocks.push(...renderText(rest, `${keyBase}-${guard}`, colors));
            break;
        }

        blocks.push(...renderText(rest.slice(0, environment.index), `${keyBase}-${guard}-t`, colors));
        blocks.push(renderEnvironment(environment[1], environment[2], `${keyBase}-${guard}-e`, colors));
        rest = rest.slice(environment.index + environment[0].length);
    }

    return blocks;
}

const Latex: FunctionComponent<{ source: string; idPrefix?: string }> = ({ source, idPrefix = 'tex' }) => {
    const { text, colors } = prepare(source);

    return <>{renderBlocks(text, idPrefix, colors)}</>;
};

export default Latex;
