import type { FunctionComponent } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { mailHref } from '../data/profile';

const GITHUB_URL = 'https://github.com/jarrousse-eliot';

const Footer: FunctionComponent = () => {
    const { t } = useTranslation();
    const year = new Date().getFullYear();

    return (
        <footer className="site-footer">
            <div className="site-footer__inner">
                <p className="site-footer__copy">{t('footer.copyright', { year })}</p>

                <nav className="site-footer__links" aria-label={t('footer.links')}>
                    <Link to="/legal">{t('footer.legal')}</Link>
                    <a href={GITHUB_URL} target="_blank" rel="noopener noreferrer">
                        {t('footer.github')}
                    </a>
                    <a href={mailHref}>{t('footer.email')}</a>
                </nav>
            </div>
        </footer>
    );
};

export default Footer;
