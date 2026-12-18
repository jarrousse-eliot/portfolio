import { Suspense, lazy } from 'react';
import type { FunctionComponent } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import Icon from '../components/Icon';
import Markdown from '../components/Markdown';

// KaTeX and its fonts are large: they are only downloaded for a LaTeX article.
const Latex = lazy(() => import('../components/Latex'));
import { formatPostDate, languageName, postLanguage, posts } from '../data/posts';
import { usePageMeta } from '../components/usePageMeta';

const Post: FunctionComponent = () => {
    const { slug } = useParams();
    const { t, i18n } = useTranslation();
    const post = posts.find((item) => item.slug === slug);
    usePageMeta(post ? post.title : t('nav.blog'), post ? post.summary || t('blog.intro') : t('blog.not_found'));

    if (!post) {
        return (
            <section className="page">
                <h1 className="page__title">{t('nav.blog')}</h1>
                <p className="page__lead">{t('blog.not_found')}</p>
                <Link className="post__back" to="/blog">
                    <Icon name="arrow-left"/> {t('blog.back')}
                </Link>
            </section>
        );
    }

    return (
        <article className="page post">
            <Link className="post__back" to="/blog">
                <Icon name="arrow-left"/> {t('blog.back')}
            </Link>
            <h1 className="page__title">{post.title}</h1>
            {post.pinned && <p className="pinned-badge">{t('blog.pinned')}</p>}
            <p className="post__date">{formatPostDate(post.date, i18n.language)}</p>
            {post.lang !== postLanguage(i18n.language) && (
                <p className="post__language">
                    {t('blog.in_language', { language: languageName(post.lang, i18n.language) })}
                </p>
            )}
            <div className={`post__body post__body--${post.format}`}>
                {post.format === 'latex' ? (
                    <Suspense fallback={null}>
                        <Latex source={post.body} idPrefix={post.slug}/>
                    </Suspense>
                ) : (
                    <Markdown text={post.body} idPrefix={post.slug}/>
                )}
            </div>
        </article>
    );
};

export default Post;
