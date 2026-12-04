import type { FunctionComponent, ReactNode } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { formatPostDate, posts } from '../data/posts';

/**
 * Renders the body without a Markdown dependency and without ever injecting HTML:
 * blank lines separate blocks, "## " makes a heading and "- " a list item.
 */
const renderBody = (body: string): ReactNode[] =>
    body
        .split(/\n\s*\n/)
        .map((block) => block.trim())
        .filter(Boolean)
        .map((block, index) => {
            const lines = block.split('\n').map((line) => line.trim());

            if (lines.every((line) => line.startsWith('- '))) {
                return (
                    <ul key={index}>
                        {lines.map((line, position) => (
                            <li key={position}>{line.slice(2)}</li>
                        ))}
                    </ul>
                );
            }

            if (lines.length === 1 && lines[0].startsWith('## ')) {
                return <h2 key={index}>{lines[0].slice(3)}</h2>;
            }

            return <p key={index}>{lines.join(' ')}</p>;
        });

const Post: FunctionComponent = () => {
    const { slug } = useParams();
    const { t, i18n } = useTranslation();
    const post = posts.find((item) => item.slug === slug);

    if (!post) {
        return (
            <section className="page">
                <h1 className="page__title">{t('nav.blog')}</h1>
                <p className="page__lead">{t('blog.not_found')}</p>
                <Link className="post__back" to="/blog">
                    ← {t('blog.back')}
                </Link>
            </section>
        );
    }

    return (
        <article className="page post">
            <Link className="post__back" to="/blog">
                ← {t('blog.back')}
            </Link>
            <h1 className="page__title">{post.title}</h1>
            <p className="post__date">{formatPostDate(post.date, i18n.language)}</p>
            <div className="post__body">{renderBody(post.body)}</div>
        </article>
    );
};

export default Post;
