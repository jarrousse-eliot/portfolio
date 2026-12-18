import type { FunctionComponent } from "react";
import { useState, useMemo } from "react";
import { Link } from "react-router-dom";
import { projects } from '../data/projects';
import { resolveAsset } from '../data/assets';
import { parseRepoUrl } from '../data/repository';
import { useTranslation } from "react-i18next";
import Icon from "../components/Icon";
import TagContext from "../components/tagContext";
import { usePageMeta } from "../components/usePageMeta";
import '../styles/projects.css';
import type { TFunction } from "i18next";

const unique = (keys: string[]) => Array.from(new Set(keys));

// Technologies and tags are filtered separately so the toolbar can label each group.
const technologyKeys = unique(projects.flatMap(p => p.technologies));
const tagKeys = unique(projects.flatMap(p => p.tags));

function getTagName(key: string, t: TFunction<"translation",undefined>): string {
    return t(key, { ns: "tags" });
}

function scoreProject(
    project: typeof projects[0],
    query: string,
    t: TFunction<"translation",undefined>
): number {
    if (!query.trim()) return 1;
    const q = query.toLowerCase();

    const projectName = t('name', { ns: project.title, defaultValue: project.title }).toLowerCase();
    const projectDesc = t('description', { ns: project.title, defaultValue: project.description }).toLowerCase();
    const techNames = project.technologies.map(k => getTagName(k, t).toLowerCase());
    const tagNames = project.tags.map(k => getTagName(k, t).toLowerCase());

    let score = 0;
    if (projectName.includes(q)) score += 10;
    if (projectName.startsWith(q)) score += 5;
    if (projectDesc.includes(q)) score += 4;
    techNames.forEach(n => { if (n.includes(q)) score += 3; });
    tagNames.forEach(n => { if (n.includes(q)) score += 2; });

    return score;
}

const Projects: FunctionComponent = () => {
    const { t } = useTranslation();
    usePageMeta(t('nav.projects', { ns: 'common' }), t('meta.projects'));
    const [query, setQuery] = useState("");
    const [activeTags, setActiveTags] = useState<Set<string>>(new Set());

    const toggleTag = (key: string) => {
        setActiveTags(prev => {
            const next = new Set(prev);
            if (next.has(key)) {
                next.delete(key);
            } else {
                next.add(key);
            }
            return next;
        });
    };

    const filteredAndSorted = useMemo(() => {
        return projects
            .map(p => ({ project: p, score: scoreProject(p, query, t) }))
            .filter(({ project, score }) => {
                const matchesQuery = !query.trim() || score > 0;
                const matchesTags = activeTags.size === 0 || [...activeTags].every(
                    tag => project.technologies.includes(tag) || project.tags.includes(tag)
                );
                return matchesQuery && matchesTags;
            })
            .sort((a, b) => b.score - a.score)
            .map(({ project }) => project);
    }, [query, activeTags, t]);

    const hasActiveFilters = query.trim() !== "" || activeTags.size > 0;

    const filters = (keys: string[]) => (
        <div className="filter-tags">
            {keys.map(key => (
                <button
                    key={key}
                    type="button"
                    className={"techno filter-tag" + (activeTags.has(key) ? ' active' : '')}
                    aria-pressed={activeTags.has(key)}
                    onClick={() => toggleTag(key)}
                >
                    {getTagName(key, t)}
                </button>
            ))}
        </div>
    );

    return (
        <section className="page">
            <div className="projects-head">
                <h1 className="page__title">{t('nav.projects', { ns: 'common' })}</h1>
                <p className="projects-count">
                    {t('projects.results_count', { ns: 'common', count: filteredAndSorted.length })}
                </p>
            </div>

            <div className="projects-toolbar">
                <div className="projects-search-bar">
                    <Icon name="magnifying-glass" className="search-icon"/>
                    <input
                        type="text"
                        className="projects-search-input"
                        placeholder={t('projects.search_placeholder', { ns: 'common' })}
                        value={query}
                        onChange={e => setQuery(e.target.value)}
                        aria-label={t('projects.search_placeholder', { ns: 'common' })}
                    />
                    {query && (
                        <button
                            type="button"
                            className="search-clear"
                            onClick={() => setQuery("")}
                            aria-label={t('projects.clear_search', { ns: 'common', defaultValue: 'Clear search' })}
                        >
                            ✕
                        </button>
                    )}
                </div>

                <div className="projects-filters">
                    <div className="projects-filter-group">
                        <span className="filter-label">{t('technologies', { ns: 'common' })}</span>
                        {filters(technologyKeys)}
                    </div>
                    <div className="projects-filter-group">
                        <span className="filter-label">{t('project.tags', { defaultValue: 'Tags' })}</span>
                        {filters(tagKeys)}
                    </div>
                    {activeTags.size > 0 && (
                        <button type="button" className="filter-clear" onClick={() => setActiveTags(new Set())}>
                            {t('projects.clear_filters', { ns: 'common' })}
                        </button>
                    )}
                </div>
            </div>

            {filteredAndSorted.length === 0 ? (
                <div className="no-results">
                    <Icon name="face-frown" className="no-results-icon"/>
                    <p className="no-results-title">{t('projects.no_results', { ns: 'common' })}</p>
                    <p className="no-results-sub">{t('projects.no_results_hint', { ns: 'common' })}</p>
                    {hasActiveFilters && (
                        <button
                            className="btn no-results-reset"
                            onClick={() => { setQuery(""); setActiveTags(new Set()); }}
                        >
                            {t('projects.reset', { ns: 'common' })}
                        </button>
                    )}
                </div>
            ) : (
                <div className="projects-grid">
                    {filteredAndSorted.map(project => {
                        const name = t(`${project.title}.name`, { ns: 'projects', defaultValue: project.title });
                        const description = t(`${project.title}.description`, { ns: 'projects', defaultValue: project.description });
                        const href = `/projects/${encodeURIComponent(project.title)}`;
                        const repoLabel = parseRepoUrl(project.repo)?.host === 'gitlab' ? 'GitLab' : 'GitHub';

                        return (
                            <article className="project-tile" key={project.title}>
                                <Link
                                    className="project-tile__cover"
                                    to={href}
                                    aria-hidden={project.image ? undefined : true}
                                    tabIndex={project.image ? undefined : -1}
                                >
                                    {project.image ? (
                                        <img src={resolveAsset(project.image)} alt={project.imageAlt || name} loading="lazy"/>
                                    ) : (
                                        <span className="project-tile__monogram">{name.charAt(0).toUpperCase()}</span>
                                    )}
                                </Link>

                                <div className="project-tile__body">
                                    <h2 className="project-tile__title">
                                        <Link to={href}>{name}</Link>
                                    </h2>
                                    <p className="project-tile__desc">{description}</p>
                                </div>

                                {project.technologies.length > 0 && (
                                    <div className="project-tile__chips">
                                        {project.technologies.map(techno => (
                                            <TagContext key={techno} tag={techno}/>
                                        ))}
                                    </div>
                                )}

                                {project.tags.length > 0 && (
                                    <div className="project-tile__chips project-tile__chips--tags">
                                        {project.tags.map(tag => (
                                            <TagContext key={tag} tag={tag}/>
                                        ))}
                                    </div>
                                )}

                                <div className="project-tile__foot">
                                    <Link className="project-tile__details" to={href}>
                                        {t('projects.details', { ns: 'common' })}
                                        <Icon name="arrow-right"/>
                                    </Link>
                                    <div className="project-tile__links">
                                        {project.repo && (
                                            <a href={project.repo} target="_blank" rel="noopener noreferrer">
                                                {repoLabel} <Icon name="arrow-up-right-from-square"/>
                                            </a>
                                        )}
                                        {project.demo && (
                                            <a href={project.demo} target="_blank" rel="noopener noreferrer">
                                                {t('project.demo')} <Icon name="arrow-up-right-from-square"/>
                                            </a>
                                        )}
                                    </div>
                                </div>
                            </article>
                        );
                    })}
                </div>
            )}
        </section>
    );
};

export default Projects;
