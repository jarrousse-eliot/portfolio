import type { FunctionComponent } from 'react';
import type { Post, PostFormat } from '../../data/posts';
import { moveItem, uniqueKey } from './helpers';
import { ItemActions, SelectField, TextField } from './fields';
import SourceEditor from './SourceEditor';

const FORMATS: { value: PostFormat; label: string }[] = [
    { value: 'markdown', label: 'Markdown (.md)' },
    { value: 'latex', label: 'LaTeX (.tex)' },
];

/**
 * What the two renderers actually understand — see src/components/Markdown.tsx and
 * src/components/Latex.tsx. Keeping the list short is the point: a syntax the renderer
 * ignores would be silently dropped from the page.
 */
const MARKDOWN_HELP: { syntax: string; meaning: string }[] = [
    { syntax: '# Heading', meaning: 'Section title. ## and ### nest under it; the article title is already the page heading.' },
    { syntax: '**bold** · *italic*', meaning: 'Emphasis. _italic_ works too.' },
    { syntax: '`code`', meaning: 'Inline code.' },
    { syntax: '[text](https://example.com)', meaning: 'Link. Links outside the site open in a new tab.' },
    { syntax: '![alt](https://example.com/a.png)', meaning: 'Image.' },
    { syntax: '- item', meaning: 'Bullet list, one item per line. Use 1. item for a numbered list.' },
    { syntax: '> text', meaning: 'Quote.' },
    { syntax: '```', meaning: 'Code block: open and close it with three backticks.' },
    { syntax: '---', meaning: 'Horizontal rule.' },
    { syntax: '(blank line)', meaning: 'Separates paragraphs.' },
];

const LATEX_HELP: { syntax: string; meaning: string }[] = [
    { syntax: '\\section{…}', meaning: 'Heading. \\subsection{…} and \\subsubsection{…} nest under it.' },
    { syntax: '\\textbf{…} \\textit{…}', meaning: 'Bold and italic. Also \\texttt{…}, \\underline{…}, \\textsc{…}.' },
    { syntax: '\\href{url}{text}', meaning: 'Link.' },
    { syntax: '\\begin{itemize}\\item …\\end{itemize}', meaning: 'Bullet list. Use enumerate for numbers, description for term lists.' },
    { syntax: '\\begin{tabular}{l l} a & b \\\\ \\end{tabular}', meaning: 'Table, one & between cells and \\\\ at the end of a row. tabularx works too.' },
    { syntax: '$x^2$ · \\[ … \\]', meaning: 'Maths: inline with $…$, on its own line with \\[ … \\] or an equation environment.' },
    { syntax: '\\textcolor{red}{…}', meaning: 'Colour a run of text; any CSS colour name or #hex.' },
    { syntax: '\\hfill · \\vspace{1em}', meaning: 'Push content to the right, or add vertical / horizontal space.' },
    { syntax: "\\'e · \\c{c} · \\\"u", meaning: 'Accents: é, ç, ü.' },
    { syntax: '\\newcommand{\\name}{…}', meaning: 'Your own macros are expanded wherever they are used.' },
];

const FormattingHelp: FunctionComponent<{ format: PostFormat }> = ({ format }) => (
    <details className="admin-help">
        <summary>Formatting help — {format === 'latex' ? 'LaTeX' : 'Markdown'}</summary>

        <dl className="admin-help__list">
            {(format === 'latex' ? LATEX_HELP : MARKDOWN_HELP).map((entry) => (
                <div className="admin-help__row" key={entry.syntax}>
                    <dt>
                        <code>{entry.syntax}</code>
                    </dt>
                    <dd>{entry.meaning}</dd>
                </div>
            ))}
        </dl>

        {format === 'latex' ? (
            <p className="admin-hint">
                The preamble (<code>\documentclass</code>, <code>\usepackage</code>, <code>\newcommand</code> definitions and the
                rest), <code>\maketitle</code> and anything inside <code>\iffalse … \fi</code> are handled for you: the title, date
                and summary come from the fields above. Paste a whole .tex document if you like — the body between{' '}
                <code>\begin&#123;document&#125;</code> and <code>\end&#123;document&#125;</code> is what gets rendered.
            </p>
        ) : (
            <p className="admin-hint">
                Raw HTML is not rendered — only the syntax above. The title, date and summary come from the fields above, not from the
                body.
            </p>
        )}
    </details>
);

interface BlogEditorProps {
    posts: Post[];
    onChange: (posts: Post[]) => void;
}

const BlogEditor: FunctionComponent<BlogEditorProps> = ({ posts, onChange }) => {
    const update = (index: number, patch: Partial<Post>) => {
        onChange(posts.map((post, position) => (position === index ? { ...post, ...patch } : post)));
    };

    const add = () => {
        const slug = uniqueKey('new-article', posts.map((post) => post.slug));
        onChange([
            { slug, title: '', date: new Date().toISOString().slice(0, 10), summary: '', body: '', format: 'markdown' as PostFormat },
            ...posts,
        ]);
    };

    return (
        <div>
            <p className="admin-hint">
                Each article is a file in <code>content/blog/</code> — <code>.md</code> for Markdown, <code>.tex</code> for LaTeX.
                There is one version per article, in the language you write it in. The newest date is shown first. Removing an
                article deletes its file when you save, and switching the format replaces the file with the other extension.
            </p>

            {posts.length === 0 && <p className="admin-hint">No articles yet — “Add article” creates the first one.</p>}

            {posts.map((post, index) => (
                <article className="admin-item" key={`${post.slug}-${index}`}>
                    <div className="admin-item__head">
                        <span className="admin-item__title">{post.title || post.slug || '(untitled article)'}</span>
                        <ItemActions
                            onMoveUp={index > 0 ? () => onChange(moveItem(posts, index, -1)) : undefined}
                            onMoveDown={index < posts.length - 1 ? () => onChange(moveItem(posts, index, 1)) : undefined}
                            onRemove={() => onChange(posts.filter((_, position) => position !== index))}
                            removeLabel={`Remove ${post.title || post.slug}`}
                        />
                    </div>

                    <div className="admin-grid admin-grid--2">
                        <SelectField
                            label="Format"
                            value={post.format}
                            options={FORMATS}
                            onChange={(value) => update(index, { format: value as PostFormat })}
                            hint="Switching format keeps the text as it is; it is not converted."
                        />
                        <TextField
                            label="Slug (key)"
                            value={post.slug}
                            onChange={(value) => update(index, { slug: value })}
                            hint="Used in the address: /#/blog/<slug>. Keep it short and lowercase."
                        />
                        <TextField
                            label="Publication date"
                            value={post.date}
                            onChange={(value) => update(index, { date: value })}
                            type="date"
                        />
                    </div>

                    <TextField label="Title" value={post.title} onChange={(value) => update(index, { title: value })} />
                    <TextField
                        label="Summary"
                        value={post.summary}
                        onChange={(value) => update(index, { summary: value })}
                        multiline
                        hint="One or two lines shown in the list and on the home page."
                    />
                    <SourceEditor
                        label={post.format === 'latex' ? 'Body (LaTeX)' : 'Body (Markdown)'}
                        value={post.body}
                        format={post.format}
                        onChange={(value) => update(index, { body: value })}
                        hint="Colours show the syntax as you type; saved articles keep the plain text."
                    />
                    <FormattingHelp format={post.format} />
                </article>
            ))}

            <button type="button" className="btn" onClick={add}>
                Add article
            </button>
        </div>
    );
};

export default BlogEditor;
