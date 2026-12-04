import { useRef, useState } from 'react';
import type { FunctionComponent } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import ProfileCard from './ProfileCard';
import { useDismiss } from './useDismiss';

const AccountMenu: FunctionComponent = () => {
    const { t } = useTranslation();
    const [open, setOpen] = useState(false);
    const wrapper = useRef<HTMLDivElement>(null);

    useDismiss(wrapper, open, () => setOpen(false));

    return (
        <div className="header-menu" ref={wrapper}>
            <button
                type="button"
                className="icon-button"
                onClick={() => setOpen((value) => !value)}
                aria-label={t('account.label')}
                aria-expanded={open}
                aria-haspopup="true"
            >
                <i className="fa-solid fa-circle-user" aria-hidden="true" />
            </button>
            {open && (
                <div className="header-menu__panel" role="dialog" aria-label={t('account.label')}>
                    <ProfileCard />
                    <div className="header-menu__links">
                        <Link className="header-menu__link" to="/contact" onClick={() => setOpen(false)}>
                            <i className="fa-solid fa-envelope" aria-hidden="true" />
                            {t('nav.contact')}
                        </Link>
                        <Link className="header-menu__link" to="/admin" onClick={() => setOpen(false)}>
                            <i className="fa-solid fa-pen-to-square" aria-hidden="true" />
                            {t('account.edit')}
                        </Link>
                        <a
                            className="header-menu__link"
                            href="https://github.com/jarrousse-eliot"
                            target="_blank"
                            rel="noopener noreferrer"
                        >
                            <i className="fa-brands fa-github" aria-hidden="true" />
                            GitHub
                        </a>
                        <a
                            className="header-menu__link"
                            href="https://linkedin.com/in/eliot-jarrousse/"
                            target="_blank"
                            rel="noopener noreferrer"
                        >
                            <i className="fa-brands fa-linkedin" aria-hidden="true" />
                            LinkedIn
                        </a>
                    </div>
                </div>
            )}
        </div>
    );
};

export default AccountMenu;
