import type { FunctionComponent } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { projects } from '../data/projects';
import { resolveAsset } from '../data/assets';
import { parseRepoUrl } from '../data/repository';
import { formatPostDate, postLanguage, postsIn } from '../data/posts';
import { mailHref, profile } from '../data/profile';
import Icon from '../components/Icon';
import TagContext from '../components/tagContext';
import { usePageMeta } from '../components/usePageMeta';

const Home: FunctionComponent = () => {
    const { t, i18n } = useTranslation();
    usePageMeta(null, t('meta.home'));
    const latest = postsIn(postLanguage(i18n.language)).slice(0, 3);

    return (
        <section className="page">
            <header className="hero">
                <p className="hero__availability">
                    <span className="hero__dot" aria-hidden="true"/>
                    {t('profile.open_to_work')}
                </p>
                <h1 className="hero__title">{profile.name}</h1>
                <p className="hero__role">{t('title')}</p>
                <p className="hero__intro">{t('intro')}</p>
                <div className="hero__actions">
                    <Link className="btn btn--solid" to="/projects">{t('home.see_projects')}</Link>
                    <a className="btn" href={mailHref}>{t('home.email')}</a>
                </div>
            </header>

            <section className="home__section" aria-labelledby="home-work">
                <div className="home__section-head">
                    <h2 className="page__section-title" id="home-work">{t('home.selected_work')}</h2>
                    <Link className="home__section-link" to="/projects">{t('home.all_projects')} <Icon name="arrow-right"/></Link>
                </div>

                <div className="work-grid">
                    {projects.map((project) => {
                        const name = t(`${project.title}.name`, { ns: 'projects', defaultValue: project.title });
                        const description = t(`${project.title}.description`, { ns: 'projects', defaultValue: project.description });
                        const href = `/projects/${encodeURIComponent(project.title)}`;

                        return (
                            <article className="work-card" key={project.title}>
                                <Link
                                    className="work-card__cover"
                                    to={href}
                                    aria-hidden={project.image ? undefined : true}
                                    tabIndex={project.image ? undefined : -1}
                                >
                                    {project.image ? (
                                        <img src={resolveAsset(project.image)} alt={project.imageAlt || name} loading="lazy"/>
                                    ) : (
                                        <Icon name="image"/>
                                    )}
                                </Link>
                                <h2 className="work-card__title">
                                    <Link to={href}>{name}</Link>
                                </h2>
                                <p className="work-card__desc">{description}</p>

                                <div className="work-card__foot">
                                    {project.technologies.length > 0 && (
                                        <div className="work-card__tags">
                                            {project.technologies.slice(0, 4).map((techno) => (
                                                <TagContext key={techno} tag={techno}/>
                                            ))}
                                        </div>
                                    )}

                                    {(project.repo || project.demo) && (
                                        <div className="work-card__links">
                                            {project.repo && (
                                                <a href={project.repo} target="_blank" rel="noopener noreferrer">
                                                    {parseRepoUrl(project.repo)?.host === 'gitlab' ? 'GitLab' : 'GitHub'}{' '}
                                                    <Icon name="arrow-up-right-from-square"/>
                                                </a>
                                            )}
                                            {project.demo && (
                                                <a href={project.demo} target="_blank" rel="noopener noreferrer">
                                                    {t('project.demo')} <Icon name="arrow-up-right-from-square"/>
                                                </a>
                                            )}
                                        </div>
                                    )}
                                </div>
                            </article>
                        );
                    })}
                </div>
            </section>

            {latest.length > 0 && (
                <section className="home__section" aria-labelledby="home-notes">
                    <div className="home__section-head">
                        <h2 className="page__section-title" id="home-notes">{t('blog.latest')}</h2>
                        <Link className="home__section-link" to="/blog">{t('home.all_posts')} <Icon name="arrow-right"/></Link>
                    </div>

                    <ul className="post-list post-list--compact">
                        {latest.map((post) => (
                            <li key={post.slug}>
                                <Link className="post-row" to={`/blog/${post.slug}`}>
                                    <span className="post-row__date">{formatPostDate(post.date, i18n.language)}</span>
                                    <span className="post-row__title">{post.title}</span>
                                </Link>
                            </li>
                        ))}
                    </ul>
                </section>
            )}
        </section>
    );
};

export default Home;
