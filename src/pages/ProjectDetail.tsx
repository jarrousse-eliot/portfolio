import type { FunctionComponent } from 'react';
import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import Icon from '../components/Icon';
import Markdown from '../components/Markdown';
import TagContext from '../components/tagContext';
import { projects } from '../data/projects';
import { formatPostDate } from '../data/posts';
import { fetchReadme, fetchRepoDetails, parseRepoUrl, prepareReadme } from '../data/repository';
import type { RepoDetails } from '../data/repository';
import '../styles/projects.css';
import { usePageMeta } from '../components/usePageMeta';

type Loaded = {
    /** Repository URL the answer belongs to, so a previous project is never shown. */
    repo: string;
    details: RepoDetails | null;
    readme: string | null;
};

const ProjectDetail: FunctionComponent = () => {
    const { slug } = useParams();
    const { t, i18n } = useTranslation();
    const project = projects.find((item) => item.title === slug);
    const repo = useMemo(() => (project ? parseRepoUrl(project.repo) : null), [project]);

    const [result, setResult] = useState<Loaded | null>(null);

    const pageName = project ? t(`${project.title}.name`, { ns: 'projects', defaultValue: project.title }) : null;
    const pageDescription = project
        ? t(`${project.title}.description`, { ns: 'projects', defaultValue: project.description })
        : t('project.not_found');
    usePageMeta(pageName ?? t('nav.projects', { ns: 'common' }), pageDescription);

    // Nothing is set before the answer arrives: until then the page shows its loading line, and a
    // result kept from a previously opened project is ignored.
    useEffect(() => {
        if (!repo) return;

        let live = true;

        void (async () => {
            const details = await fetchRepoDetails(repo);
            const readme = await fetchReadme(repo, details?.branch ?? null);
            if (!live) return;

            setResult({ repo: repo.url, details, readme: readme ? prepareReadme(readme) : null });
        })();

        return () => {
            live = false;
        };
    }, [repo]);

    const loaded = repo && result?.repo === repo.url ? result : null;
    const loading = Boolean(repo) && loaded === null;

    if (!project) {
        return (
            <section className="page">
                <h1 className="page__title">{t('nav.projects', { ns: 'common' })}</h1>
                <p className="page__lead">{t('project.not_found')}</p>
                <Link className="post__back" to="/projects">
                    <Icon name="arrow-left"/> {t('project.back')}
                </Link>
            </section>
        );
    }

    const name = t(`${project.title}.name`, { ns: 'projects', defaultValue: project.title });
    const description = t(`${project.title}.description`, { ns: 'projects', defaultValue: project.description });
    const details = loaded?.details ?? null;

    const facts: { label: string; value: string }[] = [];
    if (details) {
        const number = (value: number): string => value.toLocaleString(i18n.language);

        if (details.stars !== null) facts.push({ label: t('project.stars'), value: number(details.stars) });
        if (details.forks !== null) facts.push({ label: t('project.forks'), value: number(details.forks) });
        if (details.openIssues !== null) facts.push({ label: t('project.issues'), value: number(details.openIssues) });
        if (details.language) facts.push({ label: t('project.language'), value: details.language });
        if (details.license) facts.push({ label: t('project.license'), value: details.license });
        if (details.branch) facts.push({ label: t('project.branch'), value: details.branch });
        if (details.updatedAt) {
            facts.push({ label: t('project.updated'), value: formatPostDate(details.updatedAt.slice(0, 10), i18n.language) });
        }
    }

    return (
        <section className="page project">
            <Link className="post__back" to="/projects">
                <Icon name="arrow-left"/> {t('project.back')}
            </Link>

            <h1 className="page__title">{name}</h1>
            <p className="page__lead">{description}</p>

            {details?.archived && <p className="project__badge">{t('project.archived')}</p>}

            <p className="taglist">
                <strong>{t('technologies', { ns: 'common' })}:</strong>
                {project.technologies.map((techno) => (
                    <TagContext key={techno} tag={techno}/>
                ))}
            </p>
            <p className="taglist">
                <strong>{t('project.tags')}:</strong>
                {project.tags.map((tag) => (
                    <TagContext key={tag} tag={tag}/>
                ))}
            </p>

            <p className="project__actions">
                <a href={project.repo} target="_blank" rel="noopener noreferrer" className="btn">
                    {repo?.host === 'gitlab' ? 'GitLab' : 'GitHub'}
                </a>
                {project.demo && (
                    <a href={project.demo} target="_blank" rel="noopener noreferrer" className="btn">
                        {t('project.demo')}
                    </a>
                )}
            </p>

            {facts.length > 0 && (
                <dl className="repo-facts">
                    {facts.map((fact) => (
                        <div className="repo-fact" key={fact.label}>
                            <dt>{fact.label}</dt>
                            <dd>{fact.value}</dd>
                        </div>
                    ))}
                </dl>
            )}

            {details && details.topics.length > 0 && (
                <p className="taglist">
                    <strong>{t('project.repository_topics')}:</strong>
                    {details.topics.map((topic) => (
                        <span className="techno techno--plain" key={topic}>
                            {topic}
                        </span>
                    ))}
                </p>
            )}

            <div className="post__body project__readme">
                {loaded?.readme ? (
                    <>
                        <h2>{t('project.readme')}</h2>
                        <Markdown text={loaded.readme} idPrefix={`repo-${project.title}`}/>
                    </>
                ) : (
                    <p className="project__status">{loading ? t('project.loading') : t('project.no_readme')}</p>
                )}
            </div>
        </section>
    );
};

export default ProjectDetail;
