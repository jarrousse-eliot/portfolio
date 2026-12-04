import type { FunctionComponent } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import Markdown from '../components/Markdown';
import { formatPostDate, posts } from '../data/posts';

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
            <div className="post__body">
                <Markdown text={post.body} idPrefix={post.slug}/>
            </div>
        </article>
    );
};

export default Post;
