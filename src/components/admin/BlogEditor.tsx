import type { FunctionComponent } from 'react';
import type { Post, PostFormat } from '../../data/posts';
import { moveItem, uniqueKey } from './helpers';
import { ItemActions, SelectField, TextField } from './fields';

const FORMATS: { value: PostFormat; label: string }[] = [
    { value: 'markdown', label: 'Markdown (.md)' },
    { value: 'latex', label: 'LaTeX (.tex)' },
];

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
                    <TextField
                        label={post.format === 'latex' ? 'Body (LaTeX)' : 'Body (Markdown)'}
                        value={post.body}
                        onChange={(value) => update(index, { body: value })}
                        multiline
                        rows={14}
                        hint={
                            post.format === 'latex'
                                ? '\\section{…}, \\textbf{…}, \\href{url}{text}, \\begin{itemize}\\item …, $x^2$, \\begin{equation}…\\end{equation}.'
                                : '# heading, **bold**, *italic*, `code`, [link](https://…), - list, > quote, ```code block```.'
                        }
                    />
                </article>
            ))}

            <button type="button" className="btn" onClick={add}>
                Add article
            </button>
        </div>
    );
};

export default BlogEditor;
