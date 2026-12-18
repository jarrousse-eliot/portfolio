import type { FunctionComponent } from 'react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import Icon from '../components/Icon';
import TagContext from '../components/tagContext';
import { experience, localiseExperience } from '../data/experience';
import { formations, degreeLabel } from '../data/formations';
import { resolveAsset } from '../data/assets';
import { usePageMeta } from '../components/usePageMeta';

/** `April – August 2026` -> `{ years: '2026', detail: 'April – August' }`, `2022-2026 (Now)` -> `{ years: '2022 – 2026', detail: 'now' }`. */
const splitPeriod = (value: string) => {
    const years = value.match(/\d{4}/g) ?? [];

    if (years.length === 0) return { years: value, detail: '' };

    const range = years.length > 1 ? `${years[0]} – ${years[years.length - 1]}` : years[0];
    const detail = /now/i.test(value)
        ? 'now'
        : value.replace(/\d{4}/g, '').replace(/[–-]\s*$/, '').trim();

    return { years: range, detail };
};

/** School logo, or the first letter of the school / company when there is no usable picture. */
const Mark: FunctionComponent<{ logo?: string; label: string; alt?: string }> = ({ logo, label, alt }) => {
    const [failed, setFailed] = useState(false);

    return (
        <span className="edu__logo">
            {logo && !failed
                ? <img className="edu__logo-image" src={resolveAsset(logo)} alt={alt || label} onError={() => setFailed(true)}/>
                : <span aria-hidden="true">{label.slice(0, 1)}</span>}
        </span>
    );
};

interface Entry {
    key: string;
    period: string;
    title: string;
    place: string;
    link?: string;
    summary?: string;
    skills: string[];
    logo?: string;
    logoAlt?: string;
    mark: string;
    /** Sort key: the last month of the entry, `9999` while it is ongoing. */
    sort: string;
}

const Formation: FunctionComponent = () => {
    const { t, i18n } = useTranslation();
    usePageMeta(t('formations.title'), t('meta.formations'));

    const entries: Entry[] = [
        ...experience.map((item) => {
            const text = localiseExperience(item, i18n.language);

            return {
                key: `${item.company}-${item.role}`,
                period: text.period,
                title: text.role,
                place: `${item.company} · ${text.place}`,
                summary: text.summary,
                skills: item.skills,
                logo: item.logo,
                logoAlt: item.logoAlt,
                mark: item.company,
                sort: item.end,
            };
        }),
        ...formations.map((item, index) => {
            const years = item.year.match(/\d{4}/g) ?? [];

            return {
                key: `${item.school}-${item.degree}-${index}`,
                period: item.year,
                title: degreeLabel(item.degree, i18n.language),
                place: item.school,
                link: item.link,
                skills: item.skills,
                logo: item.logo,
                logoAlt: item.logoAlt,
                mark: item.school,
                sort: /now/i.test(item.year) ? '9999' : `${years[years.length - 1] ?? ''}-12`,
            };
        }),
    ];

    /* One reverse-chronological list: the current cycle, then the internships, then the oldest cycle. */
    entries.sort((a, b) => b.sort.localeCompare(a.sort));

    const years = entries.flatMap((entry) => entry.period.match(/\d{4}/g) ?? []).map(Number);
    const places = [...new Set(entries.map((entry) => entry.place.split(' · ')[0]))];

    /* `ESIEA · EDF R&D · BPCE Solutions Informatiques · 2020 → 2026`. */
    const placesText = places.join(' · ');

    return (
        <section className="page">
            <h1 className="page__title">{t('formations.title')}</h1>
            <p className="page__lead">
                {placesText}
                {years.length > 0 && (
                    <>
                        {placesText && ' · '}
                        {Math.min(...years)} <Icon name="arrow-right"/> {Math.max(...years)}
                    </>
                )}
            </p>

            <ol className="edu">
                {entries.map((entry) => {
                    const span = splitPeriod(entry.period);

                    return (
                        <li className="edu__item" key={entry.key}>
                            <span className="edu__rail" aria-hidden="true">
                                <span className="edu__dot"/>
                            </span>

                            <div className="edu__period">
                                <span className="edu__years">{span.years}</span>{' '}
                                {span.detail && (
                                    <span className="edu__when">
                                        {span.detail === 'now' ? t('formations.now') : span.detail}
                                    </span>
                                )}
                            </div>

                            <div className="edu__body">
                                <Mark logo={entry.logo} label={entry.mark} alt={entry.logoAlt}/>
                                <div className="edu__text">
                                    <h2 className="edu__degree">{entry.title}</h2>
                                    <p className="edu__place">
                                        {entry.link
                                            ? (
                                                <a className="edu__school" href={entry.link} target="_blank" rel="noopener noreferrer">
                                                    {entry.place} <Icon name="arrow-up-right-from-square"/>
                                                </a>
                                            )
                                            : entry.place}
                                    </p>
                                    {entry.summary && <p className="edu__summary">{entry.summary}</p>}
                                    {entry.skills.length > 0 && (
                                        <p className="taglist edu__skills">
                                            {entry.skills.map((skill) => (
                                                <TagContext key={skill} tag={skill}/>
                                            ))}
                                        </p>
                                    )}
                                </div>
                            </div>
                        </li>
                    );
                })}
            </ol>
        </section>
    );
};

export default Formation;
