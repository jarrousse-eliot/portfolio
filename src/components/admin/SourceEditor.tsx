import { Fragment, useCallback, useEffect, useRef } from 'react';
import type { FunctionComponent } from 'react';
import type { PostFormat } from '../../data/posts';
import { highlightSource } from './sourceHighlight';

/**
 * The article body field: a textarea whose text is transparent, sitting on top of a coloured
 * copy of the same text. Both share one font, padding and wrapping rules (see .admin-code in
 * src/styles/admin.css), so what you type stays exactly over its colours, and the scroll
 * position is copied across on every scroll and edit.
 */

interface SourceEditorProps {
    label: string;
    value: string;
    format: PostFormat;
    onChange: (value: string) => void;
    hint?: string;
}

const SourceEditor: FunctionComponent<SourceEditorProps> = ({ label, value, format, onChange, hint }) => {
    const input = useRef<HTMLTextAreaElement>(null);
    const view = useRef<HTMLPreElement>(null);

    const sync = useCallback(() => {
        const textarea = input.current;
        const pre = view.current;
        if (!textarea || !pre) return;

        pre.scrollTop = textarea.scrollTop;
        pre.scrollLeft = textarea.scrollLeft;
    }, []);

    // The caret can scroll the textarea without a scroll event, and the view is re-rendered
    // from scratch when the text changes, so realign after each edit too.
    useEffect(sync, [value, sync]);

    return (
        <label className="admin-field">
            <span>{label}</span>

            <div className="admin-code">
                <pre className="admin-code__view" ref={view} aria-hidden="true">
                    {highlightSource(value, format).map((token, index) =>
                        token.kind === 'plain' ? (
                            <Fragment key={index}>{token.text}</Fragment>
                        ) : (
                            <span key={index} className={`code-${token.kind}`}>
                                {token.text}
                            </span>
                        )
                    )}
                    {/* Keeps the empty last line of a trailing newline in the layout. */}
                    {' '}
                </pre>

                <textarea
                    className="admin-code__input"
                    ref={input}
                    rows={16}
                    value={value}
                    spellCheck={false}
                    onScroll={sync}
                    onChange={(event) => onChange(event.target.value)}
                />
            </div>

            {hint && <span className="admin-hint">{hint}</span>}
        </label>
    );
};

export default SourceEditor;
