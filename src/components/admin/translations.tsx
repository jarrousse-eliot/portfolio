import type { FunctionComponent } from 'react';
import { LANGUAGES } from '../../github/content';
import type { Language } from '../../github/content';
import { LANG_LABELS } from './translationStatus';

/** Yellow triangle: something in the entry still has to be written. */
export const WarningMark: FunctionComponent<{ label: string }> = ({ label }) => (
    <span className="admin-warning" role="img" aria-label={label} title={label} />
);

interface LanguageTabsProps {
    active: Language;
    missing: Language[];
    onChange: (language: Language) => void;
    /** Named after the entry, so screen readers say “Thermonova language”. */
    label: string;
}

/** One tab per language; the tab of an incomplete translation carries the warning triangle. */
export const LanguageTabs: FunctionComponent<LanguageTabsProps> = ({ active, missing, onChange, label }) => (
    <div className="admin-lang-tabs" role="tablist" aria-label={`${label} language`}>
        {LANGUAGES.map((language) => (
            <button
                key={language}
                type="button"
                role="tab"
                className="admin-lang-tab"
                aria-selected={active === language}
                onClick={() => onChange(language)}
            >
                {LANG_LABELS[language]}
                {missing.includes(language) && <WarningMark label={`${LANG_LABELS[language]} translation is incomplete`} />}
            </button>
        ))}
    </div>
);

/** The languages still missing a field, shown on the folded summary of the entry. */
export const MissingLanguages: FunctionComponent<{ missing: Language[] }> = ({ missing }) => (
    <>
        <WarningMark label="Translation incomplete"/>
        <span>{missing.map((language) => LANG_LABELS[language]).join(' · ')}</span>
    </>
);
