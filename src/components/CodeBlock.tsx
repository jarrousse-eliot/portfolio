import { Fragment } from 'react';
import type { FunctionComponent } from 'react';
import { tokenize } from './codeSyntax';

/**
 * A code sample in an article. The tokenizer lives in ./codeSyntax so this file exports only a
 * component; the colours come from the --code-* tokens in src/styles/global.css.
 */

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
