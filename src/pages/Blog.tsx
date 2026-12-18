import type { FunctionComponent } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import type { Post } from '../data/posts';
import { formatPostDate, languageName, postLanguage, postsForList, postsIn } from '../data/posts';
import Icon from '../components/Icon';
import { usePageMeta } from '../components/usePageMeta';

const Blog: FunctionComponent = () => {
    const { t, i18n } = useTranslation();
    usePageMeta(t('nav.blog'), t('meta.blog'));
    const language = postLanguage(i18n.language);
    const mine = postsIn(language);
    const others = postsForList.filter((post) => post.lang !== language);

    const card = (post: Post, withLanguage: boolean) => (
        <li key={post.slug}>
            <article className="post-card">
                {post.pinned && <p className="pinned-badge">{t('blog.pinned')}</p>}
                <p className="post-card__date">
                    {formatPostDate(post.date, i18n.language)}
                    {withLanguage && ` · ${languageName(post.lang, i18n.language)}`}
                </p>
                <h2 className="post-card__title">
                    <Link to={`/blog/${post.slug}`}>{post.title}</Link>
                </h2>
                {post.summary && <p className="post-card__summary">{post.summary}</p>}
                <Link className="post-card__more" to={`/blog/${post.slug}`}>
                    {t('blog.read')} <Icon name="arrow-right"/>
                </Link>
            </article>
        </li>
    );

    return (
        <section className="page">
            <h1 className="page__title">{t('nav.blog')}</h1>
            <p className="page__lead">{t('blog.intro')}</p>

            {mine.length === 0 ? (
                <div className="empty-card">
                    {mine.length + others.length === 0 ? t('blog.empty') : t('blog.none_in_language')}
                </div>
            ) : (
                <ul className="post-list">{mine.map((post) => card(post, false))}</ul>
            )}

            {others.length > 0 && (
                <section className="blog__others" aria-labelledby="blog-others">
                    <h2 className="page__section-title" id="blog-others">{t('blog.other_languages')}</h2>
                    <ul className="post-list">{others.map((post) => card(post, true))}</ul>
                </section>
            )}
        </section>
    );
};

export default Blog;
