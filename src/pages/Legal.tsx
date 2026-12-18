import type { FunctionComponent } from 'react';
import { useTranslation } from 'react-i18next';
import { mailHref, profile } from '../data/profile';
import { usePageMeta } from '../components/usePageMeta';

/** Legal notice (LCEN art. 6 III) and data protection information (GDPR art. 13). */
const Legal: FunctionComponent = () => {
    const { t } = useTranslation();
    usePageMeta(t('legal.title'), t('meta.legal'));

    return (
        <section className="page legal">
            <h1 className="page__title">{t('legal.title')}</h1>
            <p className="page__lead">{t('legal.lead')}</p>

            <div className="page__section">
                <h2 className="page__section-title">{t('legal.publisher_title')}</h2>
                <p>{t('legal.publisher_body', { name: profile.name })}</p>
                <p>
                    <a href={mailHref}>{profile.email}</a>
                </p>
            </div>

            <div className="page__section">
                <h2 className="page__section-title">{t('legal.host_title')}</h2>
                <p>{t('legal.host_body')}</p>
            </div>

            <div className="page__section">
                <h2 className="page__section-title">{t('legal.data_title')}</h2>
                <p>{t('legal.data_body')}</p>
            </div>

            <div className="page__section">
                <h2 className="page__section-title">{t('legal.ip_title')}</h2>
                <p>{t('legal.ip_body')}</p>
            </div>
        </section>
    );
};

export default Legal;
