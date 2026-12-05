import type { FunctionComponent } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { formatPostDate, postsForList } from '../data/posts';

const Blog: FunctionComponent = () => {
    const { t, i18n } = useTranslation();

    return (
        <section className="page">
            <h1 className="page__title">{t('nav.blog')}</h1>
            <p className="page__lead">{t('blog.intro')}</p>

            {postsForList.length === 0 ? (
                <div className="empty-card">{t('blog.empty')}</div>
            ) : (
                <ul className="post-list">
                    {postsForList.map((post) => (
                        <li key={post.slug}>
                            <article className="post-card">
                                {post.pinned && <p className="pinned-badge">{t('blog.pinned')}</p>}
                                <p className="post-card__date">{formatPostDate(post.date, i18n.language)}</p>
                                <h2 className="post-card__title">
                                    <Link to={`/blog/${post.slug}`}>{post.title}</Link>
                                </h2>
                                {post.summary && <p className="post-card__summary">{post.summary}</p>}
                                <Link className="post-card__more" to={`/blog/${post.slug}`}>
                                    {t('blog.read')} <span aria-hidden="true">→</span>
                                </Link>
                            </article>
                        </li>
                    ))}
                </ul>
            )}
        </section>
    );
};

export default Blog;
