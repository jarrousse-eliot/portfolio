import { Fragment } from 'react';
import type { FunctionComponent } from 'react';

/**
 * A small syntax highlighter for the code samples in articles.
 *
 * It returns React elements, never HTML, so an article cannot inject markup, and every colour
 * comes from the `--code-*` tokens in src/styles/global.css, so both themes and the colour lint
 * cover it. A language that is not in the table below still gets strings, numbers and comments.
 */

type TokenKind = 'comment' | 'string' | 'number' | 'keyword' | 'function' | 'type';

type Syntax = {
    /** Markers that comment out the rest of the line. */
    line: string[];
    /** Block comment delimiters. */
    block?: [string, string];
    /** Characters, or sequences, that delimit a string. Longest first. */
    quotes: string[];
    keywords: Set<string>;
    /** Treat `\command` as a keyword (LaTeX). */
    commands?: boolean;
    caseInsensitive?: boolean;
    /** Colour capitalised words as types: useful for code, misleading for prose-like syntax. */
    types?: boolean;
};

const words = (list: string[]): Set<string> => new Set(list);

const JAVASCRIPT_KEYWORDS = [
    'async',
    'await',
    'break',
    'case',
    'catch',
    'class',
    'const',
    'continue',
    'debugger',
    'default',
    'delete',
    'do',
    'else',
    'export',
    'extends',
    'false',
    'finally',
    'for',
    'from',
    'function',
    'get',
    'if',
    'import',
    'in',
    'instanceof',
    'let',
    'new',
    'null',
    'of',
    'return',
    'set',
    'static',
    'super',
    'switch',
    'this',
    'throw',
    'true',
    'try',
    'typeof',
    'undefined',
    'var',
    'void',
    'while',
    'yield',
];

const SYNTAX: Record<string, Syntax> = {
    javascript: {
        line: ['//'],
        block: ['/*', '*/'],
        quotes: ["'", '"', '`'],
        keywords: words(JAVASCRIPT_KEYWORDS),
        types: true,
    },
    typescript: {
        line: ['//'],
        block: ['/*', '*/'],
        quotes: ["'", '"', '`'],
        keywords: words([
            ...JAVASCRIPT_KEYWORDS,
            'abstract',
            'as',
            'declare',
            'enum',
            'implements',
            'interface',
            'keyof',
            'namespace',
            'never',
            'private',
            'protected',
            'public',
            'readonly',
            'satisfies',
            'type',
            'unknown',
        ]),
        types: true,
    },
    json: {
        line: [],
        quotes: ['"'],
        keywords: words(['true', 'false', 'null']),
    },
    python: {
        line: ['#'],
        quotes: ['"""', "'''", '"', "'"],
        keywords: words([
            'and',
            'as',
            'assert',
            'async',
            'await',
            'break',
            'class',
            'continue',
            'def',
            'del',
            'elif',
            'else',
            'except',
            'False',
            'finally',
            'for',
            'from',
            'global',
            'if',
            'import',
            'in',
            'is',
            'lambda',
            'None',
            'nonlocal',
            'not',
            'or',
            'pass',
            'raise',
            'return',
            'self',
            'True',
            'try',
            'while',
            'with',
            'yield',
        ]),
        types: true,
    },
    bash: {
        line: ['#'],
        quotes: ['"', "'"],
        keywords: words([
            'case',
            'cd',
            'curl',
            'do',
            'done',
            'echo',
            'elif',
            'else',
            'esac',
            'exit',
            'export',
            'fi',
            'for',
            'function',
            'git',
            'if',
            'in',
            'local',
            'mkdir',
            'mv',
            'npm',
            'npx',
            'readonly',
            'return',
            'rm',
            'set',
            'source',
            'sudo',
            'then',
            'while',
        ]),
    },
    css: {
        line: [],
        block: ['/*', '*/'],
        quotes: ['"', "'"],
        keywords: words(['@font-face', '@import', '@keyframes', '@media', '@supports']),
    },
    html: {
        line: [],
        block: ['<!--', '-->'],
        quotes: ['"', "'"],
        keywords: words([]),
    },
    sql: {
        line: ['--'],
        quotes: ["'", '"'],
        keywords: words([
            'and',
            'as',
            'asc',
            'by',
            'create',
            'delete',
            'desc',
            'distinct',
            'from',
            'group',
            'having',
            'insert',
            'into',
            'join',
            'left',
            'limit',
            'not',
            'null',
            'on',
            'or',
            'order',
            'select',
            'set',
            'table',
            'update',
            'values',
            'where',
        ]),
        caseInsensitive: true,
    },
    latex: {
        line: ['%'],
        quotes: ['$'],
        commands: true,
        keywords: words([]),
    },
    yaml: {
        line: ['#'],
        quotes: ['"', "'"],
        keywords: words(['false', 'null', 'true']),
    },
    text: {
        line: [],
        quotes: ['"', "'"],
        keywords: words([]),
    },
};

const ALIASES: Record<string, string> = {
    bash: 'bash',
    cjs: 'javascript',
    console: 'bash',
    css: 'css',
    html: 'html',
    js: 'javascript',
    json: 'json',
    jsx: 'javascript',
    latex: 'latex',
    mjs: 'javascript',
    node: 'javascript',
    py: 'python',
    python: 'python',
    python3: 'python',
    scss: 'css',
    sh: 'bash',
    shell: 'bash',
    sql: 'sql',
    svg: 'html',
    tex: 'latex',
    terminal: 'bash',
    ts: 'typescript',
    tsx: 'typescript',
    typescript: 'typescript',
    xml: 'html',
    yaml: 'yaml',
    yml: 'yaml',
    zsh: 'bash',
};

const syntaxFor = (language: string): Syntax => SYNTAX[ALIASES[language.toLowerCase()] ?? language.toLowerCase()] ?? SYNTAX.text;

const NUMBER = /^(?:0[xX][0-9a-fA-F]+|\d[\d_]*(?:\.\d+)?(?:[eE][+-]?\d+)?)/;
const WORD = /^[A-Za-z_@$][\w@$]*/;

type Token = { text: string; kind: TokenKind | null };

const tokenize = (code: string, language: string): Token[] => {
    const syntax = syntaxFor(language);
    const tokens: Token[] = [];
    let plain = '';
    let index = 0;

    const flush = () => {
        if (!plain) return;
        tokens.push({ text: plain, kind: null });
        plain = '';
    };

    const add = (text: string, kind: TokenKind) => {
        flush();
        tokens.push({ text, kind });
    };

    while (index < code.length) {
        const rest = code.slice(index);

        if (syntax.block && rest.startsWith(syntax.block[0])) {
            const close = code.indexOf(syntax.block[1], index + syntax.block[0].length);
            const stop = close === -1 ? code.length : close + syntax.block[1].length;
            add(code.slice(index, stop), 'comment');
            index = stop;
            continue;
        }

        const lineMarker = syntax.line.find((marker) => rest.startsWith(marker));
        if (lineMarker) {
            const close = code.indexOf('\n', index);
            const stop = close === -1 ? code.length : close;
            add(code.slice(index, stop), 'comment');
            index = stop;
            continue;
        }

        if (syntax.commands && rest.startsWith('\\')) {
            const command = /^\\[A-Za-z@]+/.exec(rest);
            const stop = command ? index + command[0].length : index + 1;
            add(code.slice(index, stop), 'keyword');
            index = stop;
            continue;
        }

        const quote = syntax.quotes.find((delimiter) => rest.startsWith(delimiter));
        if (quote) {
            let cursor = index + quote.length;

            while (cursor < code.length) {
                if (code[cursor] === '\\') {
                    cursor += 2;
                    continue;
                }
                if (code.startsWith(quote, cursor)) {
                    cursor += quote.length;
                    break;
                }
                // Ordinary quotes do not span lines; backticks and triple quotes do.
                if (code[cursor] === '\n' && quote.length === 1 && quote !== '`') break;
                cursor += 1;
            }

            const stop = Math.min(cursor, code.length);
            add(code.slice(index, stop), 'string');
            index = stop;
            continue;
        }

        const number = NUMBER.exec(rest);
        if (number) {
            add(number[0], 'number');
            index += number[0].length;
            continue;
        }

        const word = WORD.exec(rest);
        if (word) {
            const value = word[0];
            const lookup = syntax.caseInsensitive ? value.toLowerCase() : value;
            const after = code.slice(index + value.length).trimStart();

            if (syntax.keywords.has(lookup)) add(value, 'keyword');
            else if (after.startsWith('(')) add(value, 'function');
            else if (syntax.types && /^[A-Z]/.test(value)) add(value, 'type');
            else plain += value;

            index += value.length;
            continue;
        }

        plain += code[index];
        index += 1;
    }

    flush();
    return tokens;
};

interface CodeBlockProps {
    code: string;
    language?: string;
}

const CodeBlock: FunctionComponent<CodeBlockProps> = ({ code, language = '' }) => (
    <pre className="code-block">
        <code>
            {tokenize(code, language).map((token, index) =>
                token.kind ? (
                    <span key={index} className={`code-${token.kind}`}>
                        {token.text}
                    </span>
                ) : (
                    <Fragment key={index}>{token.text}</Fragment>
                )
            )}
        </code>
    </pre>
);

export default CodeBlock;
