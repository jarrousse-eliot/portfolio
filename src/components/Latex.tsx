import type { FunctionComponent, ReactNode } from 'react';
import katex from 'katex';
import 'katex/dist/katex.min.css';
import { readBraced } from '../data/posts';

/**
 * Renders a LaTeX article as HTML. Supported: \section … \paragraph, \textbf, \textit,
 * \emph, \texttt, \underline, \textsc, \href, \url, \footnote, itemize/enumerate,
 * quote/quotation, center, verbatim/lstlisting, equations, and math in $…$, $$…$, \(…\).
 * Anything else is kept as written. Maths is typeset by KaTeX.
 */

const Math: FunctionComponent<{ tex: string; display?: boolean }> = ({ tex, display = false }) => {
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

const INLINE: Record<string, 'strong' | 'em' | 'code' | 'small'> = {
    textbf: 'strong',
    textit: 'em',
    emph: 'em',
    texttt: 'code',
    textsc: 'small',
};

const findMathEnd = (input: string, from: number): number => {
    for (let index = from; index < input.length; index += 1) {
        if (input[index] === '\\') {
            index += 1;
            continue;
        }
        if (input[index] === '$') return index;
    }

    return -1;
};

const renderInline = (input: string, keyBase: string): ReactNode[] => {
    const nodes: ReactNode[] = [];
    let buffer = '';
    let index = 0;
    let counter = 0;

    const flush = () => {
        if (buffer) {
            nodes.push(buffer);
            buffer = '';
        }
    };
    const push = (node: ReactNode) => {
        flush();
        nodes.push(node);
    };
    const nextKey = () => `${keyBase}-${(counter += 1)}`;

    while (index < input.length) {
        const character = input[index];

        if (character === '\\') {
            const following = input[index + 1];

            if (following === '\\') {
                push(<br key={nextKey()}/>);
                index += 2;
                continue;
            }

            if (following === '(') {
                const end = input.indexOf('\\)', index + 2);
                if (end > -1) {
                    push(<Math key={nextKey()} tex={input.slice(index + 2, end)}/>);
                    index = end + 2;
                    continue;
                }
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

            const command = /^\\([a-zA-Z]+)\*?/.exec(input.slice(index));

            if (command) {
                const name = command[1];
                let cursor = index + command[0].length;

                const argument = (): string | null => {
                    const braced = readBraced(input, cursor);
                    if (!braced) return null;
                    cursor = braced.end;
                    return braced.content;
                };

                const element = INLINE[name];
                if (element) {
                    const content = argument();
                    if (content !== null) {
                        const key = nextKey();
                        const children = renderInline(content, `${key}-in`);

                        if (element === 'strong') push(<strong key={key}>{children}</strong>);
                        else if (element === 'em') push(<em key={key}>{children}</em>);
                        else if (element === 'code') push(<code key={key}>{content}</code>);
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
                                {label ?? url}
                            </a>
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
                                {renderInline(note, `${keyBase}-fn`)}
                            </span>
                        );
                        index = cursor;
                        continue;
                    }
                }

                if (name === 'ldots' || name === 'dots') {
                    buffer += '…';
                    index = cursor;
                    continue;
                }

                if (name === 'LaTeX' || name === 'TeX') {
                    buffer += name === 'LaTeX' ? 'LaTeX' : 'TeX';
                    index = cursor;
                    continue;
                }

                if (name === 'today') {
                    buffer += new Date().toLocaleDateString();
                    index = cursor;
                    continue;
                }

                buffer += command[0];
                index = cursor;
                continue;
            }

            buffer += character;
            index += 1;
            continue;
        }

        if (character === '$') {
            if (input[index + 1] === '$') {
                const end = input.indexOf('$$', index + 2);
                if (end > -1) {
                    push(<Math key={nextKey()} tex={input.slice(index + 2, end)} display/>);
                    index = end + 2;
                    continue;
                }
            }

            const end = findMathEnd(input, index + 1);
            if (end > -1) {
                push(<Math key={nextKey()} tex={input.slice(index + 1, end)}/>);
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

        if (character === "'" && input[index + 1] === "'") {
            buffer += '”';
            index += 2;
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

        if (character === '{' || character === '}') {
            index += 1;
            continue;
        }

        buffer += character;
        index += 1;
    }

    flush();
    return nodes;
};

const HEADING = /^\\(section|subsection|subsubsection|paragraph)\*?(?:\[[^\]]*\])?/;

const renderHeading = (level: string, content: string, key: string): ReactNode => {
    const children = renderInline(content, `${key}-in`);

    if (level === 'section') return <h2 key={key}>{children}</h2>;
    if (level === 'subsection') return <h3 key={key}>{children}</h3>;
    if (level === 'subsubsection') return <h4 key={key}>{children}</h4>;

    return (
        <p key={key}>
            <strong>{children}</strong>
        </p>
    );
};

const renderText = (text: string, keyBase: string): ReactNode[] => {
    const blocks: ReactNode[] = [];

    text.split(/\n\s*\n/).forEach((chunk, chunkIndex) => {
        let rest = chunk.trim();
        let guard = 0;

        while (rest && guard < 50) {
            guard += 1;
            const heading = HEADING.exec(rest);

            if (heading) {
                const braced = readBraced(rest, heading[0].length);
                if (braced) {
                    blocks.push(renderHeading(heading[1], braced.content, `${keyBase}-h${chunkIndex}-${guard}`));
                    rest = rest.slice(braced.end).trim();
                    continue;
                }
            }

            blocks.push(
                <p key={`${keyBase}-p${chunkIndex}-${guard}`}>
                    {renderInline(rest, `${keyBase}-t${chunkIndex}-${guard}`)}
                </p>
            );
            rest = '';
        }
    });

    return blocks;
};

const ENVIRONMENT =
    /\\begin\{(itemize|enumerate|quote|quotation|center|abstract|equation|displaymath|align|gather|multline|verbatim|lstlisting)\}([\s\S]*?)\\end\{\1\}/;

const renderEnvironment = (name: string, body: string, key: string): ReactNode => {
    if (['equation', 'displaymath', 'align', 'gather', 'multline'].includes(name)) {
        return <Math key={key} tex={body.trim()} display/>;
    }

    if (name === 'verbatim' || name === 'lstlisting') {
        return (
            <pre key={key}>
                <code>{body.replace(/^\n+|\n+$/g, '')}</code>
            </pre>
        );
    }

    if (name === 'quote' || name === 'quotation') {
        return (
            <blockquote key={key}>
                <p>{renderInline(body.trim(), `${key}-q`)}</p>
            </blockquote>
        );
    }

    if (name === 'center') {
        return (
            <div key={key} className="latex-center">
                {renderInline(body.trim(), `${key}-c`)}
            </div>
        );
    }

    if (name === 'itemize' || name === 'enumerate') {
        const items = body
            .split(/\\item\b/)
            .slice(1)
            .map((item) => item.trim())
            .filter(Boolean);

        const children = items.map((item, index) => <li key={index}>{renderInline(item, `${key}-i${index}`)}</li>);

        return name === 'itemize' ? <ul key={key}>{children}</ul> : <ol key={key}>{children}</ol>;
    }

    // The abstract is shown as the article summary above the body.
    return null;
};

const Latex: FunctionComponent<{ source: string; idPrefix?: string }> = ({ source, idPrefix = 'tex' }) => {
    const text = source
        .replace(/\r\n/g, '\n')
        .replace(/(^|[^\\])%.*$/gm, '$1')
        .replace(/\\begin\{document\}/, '')
        .replace(/\\end\{document\}[\s\S]*$/, '');

    const blocks: ReactNode[] = [];
    let rest = text;
    let guard = 0;

    while (rest.trim() && guard < 200) {
        guard += 1;
        const environment = ENVIRONMENT.exec(rest);

        if (!environment) {
            blocks.push(...renderText(rest, `${idPrefix}-${guard}`));
            break;
        }

        blocks.push(...renderText(rest.slice(0, environment.index), `${idPrefix}-${guard}-t`));
        blocks.push(renderEnvironment(environment[1], environment[2], `${idPrefix}-${guard}-e`));
        rest = rest.slice(environment.index + environment[0].length);
    }

    return <>{blocks}</>;
};

export default Latex;
