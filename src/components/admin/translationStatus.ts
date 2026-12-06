import { LANGUAGES } from '../../github/content';
import type { Language, ProjectLocale } from '../../github/content';
import type { Experience, ExperienceText } from '../../data/experience';
import type { Formation } from '../../data/formations';

export const LANG_LABELS: Record<Language, string> = { en: 'English', fr: 'Français', de: 'Deutsch' };

const hasText = (value: string | undefined) => Boolean(value && value.trim());

/** Language tabs carrying a yellow triangle: at least one field is still empty. */
export const missingProjectLanguages = (locales: Record<Language, ProjectLocale>, title: string): Language[] =>
    LANGUAGES.filter((language) => {
        const text = locales[language][title];
        return !text || !hasText(text.name) || !hasText(text.description);
    });

/** The degree is the only wording of a formation that changes with the language. */
export const missingFormationLanguages = (item: Formation): Language[] =>
    LANGUAGES.filter((language) =>
        language === 'en' ? !hasText(item.degree) : !hasText(item.translations?.[language]?.degree)
    );

const EXPERIENCE_FIELDS: (keyof ExperienceText)[] = ['role', 'place', 'period', 'summary'];

export const missingExperienceLanguages = (item: Experience): Language[] =>
    LANGUAGES.filter((language) => {
        if (language === 'en') return EXPERIENCE_FIELDS.some((field) => !hasText(item[field]));

        const text = item.translations?.[language];
        return EXPERIENCE_FIELDS.some((field) => !hasText(text?.[field]));
    });