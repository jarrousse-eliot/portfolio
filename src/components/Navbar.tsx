import { useEffect, useRef, useState } from 'react';
import type { FunctionComponent } from 'react';
import { NavLink } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import Brand from './Brand';
import ProfileCard from './ProfileCard';
import AccountMenu from './AccountMenu';
import { useDismiss } from './useDismiss';

const LANGUAGES = [
    { code: 'fr', label: 'Français' },
    { code: 'en', label: 'English' },
    { code: 'de', label: 'Deutsch' },
];

const NAV_ITEMS = [
    { path: '/', label: 'nav.home' },
    { path: '/formations', label: 'nav.formations' },
    { path: '/projects', label: 'nav.projects' },
    { path: '/blog', label: 'nav.blog' },
    { path: '/work', label: 'nav.work' },
    { path: '/contact', label: 'nav.contact' },
];

type Theme = 'light' | 'dark';

const getInitialTheme = (): Theme => (document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light');

const Navbar: FunctionComponent = () => {
    const { t, i18n } = useTranslation();
    const [menuOpen, setMenuOpen] = useState(false);
    const [languagesOpen, setLanguagesOpen] = useState(false);
    const [headerLanguagesOpen, setHeaderLanguagesOpen] = useState(false);
    const [theme, setTheme] = useState<Theme>(getInitialTheme);
    const languagesRef = useRef<HTMLDivElement>(null);

    useDismiss(languagesRef, headerLanguagesOpen, () => setHeaderLanguagesOpen(false));

    useEffect(() => {
        document.body.classList.toggle('menu-open', menuOpen);
        return () => document.body.classList.remove('menu-open');
    }, [menuOpen]);

    useEffect(() => {
        if (!menuOpen) return;

        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') setMenuOpen(false);
        };

        document.addEventListener('keydown', onKeyDown);
        return () => document.removeEventListener('keydown', onKeyDown);
    }, [menuOpen]);

    const toggleTheme = () => {
        const next: Theme = theme === 'light' ? 'dark' : 'light';
        setTheme(next);
        document.documentElement.dataset.theme = next;
        try {
            window.localStorage.setItem('theme', next);
        } catch {
            /* storage can be unavailable in private mode */
        }
    };

    const currentLanguage = i18n.resolvedLanguage ?? i18n.language;

    const changeLanguage = (code: string) => {
        void i18n.changeLanguage(code);
        setLanguagesOpen(false);
        setHeaderLanguagesOpen(false);
    };

    return (
        <>
            <header className="site-header">
                <button
                    type="button"
                    className="icon-button hamburger"
                    onClick={() => setMenuOpen(true)}
                    aria-label={t('menu.open')}
                    aria-controls="site-menu"
                    aria-expanded={menuOpen}
                >
                    <i className="fa-solid fa-bars" aria-hidden="true" />
                </button>

                <span className="site-header__brand"><Brand /></span>

                <nav className="site-header__nav" aria-label={t('menu.title')}>
                    {NAV_ITEMS.map((item) => (
                        <NavLink
                            key={item.path}
                            to={item.path}
                            end={item.path === '/'}
                            className={({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')}
                        >
                            {t(item.label)}
                        </NavLink>
                    ))}
                </nav>

                <div className="site-header__actions">
                    <div className="header-menu header-menu--langs" ref={languagesRef}>
                        <button
                            type="button"
                            className="icon-button"
                            onClick={() => setHeaderLanguagesOpen((open) => !open)}
                            aria-label={t('menu.languages')}
                            aria-expanded={headerLanguagesOpen}
                            aria-haspopup="true"
                        >
                            <i className="fa-solid fa-globe" aria-hidden="true" />
                        </button>
                        {headerLanguagesOpen && (
                            <div
                                className="header-menu__panel header-menu__panel--langs"
                                role="dialog"
                                aria-label={t('menu.languages')}
                            >
                                {LANGUAGES.map((language) => (
                                    <button
                                        key={language.code}
                                        type="button"
                                        className={currentLanguage === language.code ? 'menu-lang active' : 'menu-lang'}
                                        onClick={() => changeLanguage(language.code)}
                                        aria-current={currentLanguage === language.code}
                                    >
                                        {language.label}
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>

                    <button
                        type="button"
                        className="icon-button theme-toggle"
                        onClick={toggleTheme}
                        aria-label={t(theme === 'light' ? 'theme.dark' : 'theme.light')}
                    >
                        <i className={theme === 'light' ? 'fa-solid fa-moon' : 'fa-solid fa-sun'} aria-hidden="true" />
                    </button>

                    <AccountMenu />
                </div>
            </header>

            {menuOpen && (
                <div className="menu-overlay" id="site-menu" role="dialog" aria-modal="true" aria-label={t('menu.title')}>
                    <div className="menu-overlay__inner">
                        <div className="menu-overlay__head">
                            <button
                                type="button"
                                className="icon-button"
                                onClick={() => setMenuOpen(false)}
                                aria-label={t('menu.close')}
                                autoFocus
                            >
                                <i className="fa-solid fa-xmark" aria-hidden="true" />
                            </button>
                            <Brand onNavigate={() => setMenuOpen(false)} />
                        </div>

                        <div className="menu-tiles">
                            {NAV_ITEMS.map((item) => (
                                <NavLink
                                    key={item.path}
                                    to={item.path}
                                    end={item.path === '/'}
                                    className={({ isActive }) => (isActive ? 'menu-tile active' : 'menu-tile')}
                                    onClick={() => setMenuOpen(false)}
                                >
                                    {t(item.label)}
                                </NavLink>
                            ))}
                        </div>

                        <div className={languagesOpen ? 'menu-langs open' : 'menu-langs'}>
                            <button
                                type="button"
                                className="menu-row"
                                onClick={() => setLanguagesOpen((open) => !open)}
                                aria-expanded={languagesOpen}
                            >
                                <span>{t('menu.languages')}</span>
                                <i
                                    className={languagesOpen ? 'fa-solid fa-chevron-down' : 'fa-solid fa-chevron-right'}
                                    aria-hidden="true"
                                />
                            </button>
                            <div className="menu-langs__list">
                                {LANGUAGES.map((language) => (
                                    <button
                                        key={language.code}
                                        type="button"
                                        className={currentLanguage === language.code ? 'menu-lang active' : 'menu-lang'}
                                        onClick={() => changeLanguage(language.code)}
                                        aria-current={currentLanguage === language.code}
                                    >
                                        {language.label}
                                    </button>
                                ))}
                            </div>
                        </div>

                        <button type="button" className="menu-row" onClick={toggleTheme} aria-pressed={theme === 'dark'}>
                            <span>{t('menu.theme')}</span>
                            <span className="switch" data-on={theme === 'dark'} aria-hidden="true" />
                        </button>

                        <ProfileCard />
                    </div>
                </div>
            )}
        </>
    );
};

export default Navbar;
