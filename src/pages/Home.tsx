import type { FunctionComponent } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { projects } from '../data/projects';
import { formatPostDate, postsByDate } from '../data/posts';
import { mailHref, profile } from '../data/profile';
import TagContext from '../components/tagContext';

const Home: FunctionComponent = () => {
    const { t, i18n } = useTranslation();
    const latest = postsByDate.slice(0, 3);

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
                    <Link className="home__section-link" to="/projects">{t('home.all_projects')}</Link>
                </div>

                {projects.map((project) => (
                    <article className="project-card" key={project.title}>
                        <h2>{t(`${project.title}.name`, { ns: 'projects', defaultValue: project.title })}</h2>
                        <p>{t(`${project.title}.description`, { ns: 'projects', defaultValue: project.description })}</p>
                        <p className="taglist">
                            {project.technologies.slice(0, 4).map((techno) => (
                                <TagContext key={techno} tag={techno}/>
                            ))}
                        </p>
                        <div className="project-card__actions">
                            <a className="btn" href={project.repo} target="_blank" rel="noopener noreferrer">GitHub</a>
                            {project.demo && (
                                <a className="btn" href={project.demo} target="_blank" rel="noopener noreferrer">Live Demo</a>
                            )}
                        </div>
                    </article>
                ))}
            </section>

            {latest.length > 0 && (
                <section className="home__section" aria-labelledby="home-notes">
                    <div className="home__section-head">
                        <h2 className="page__section-title" id="home-notes">{t('blog.latest')}</h2>
                        <Link className="home__section-link" to="/blog">{t('home.all_posts')}</Link>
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
