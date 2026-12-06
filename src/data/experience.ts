export type ExperienceText = {
    role: string;
    place: string;
    period: string;
    summary: string;
};

/** Languages an experience carries its own wording for; English is the base of the entry. */
export const EXPERIENCE_LANGUAGES = ['fr', 'de'] as const;
export type ExperienceLanguage = (typeof EXPERIENCE_LANGUAGES)[number];

export type Experience = {
    role: string;
    company: string;
    place: string;
    /** Shown in the date column, e.g. `April – August 2026`. */
    period: string;
    /** ISO month used to sort the merged timeline, e.g. `2026-04`. */
    start: string;
    end: string;
    /** Path under the site root, e.g. `images/logos/edf.png`; empty falls back to the initial. */
    logo: string;
    /** Describes the logo; the company name is used when it is empty. */
    logoAlt?: string;
    summary: string;
    skills: string[];
    /** Wording of the entry in another language; a field left out falls back to the English one. */
    translations?: Partial<Record<ExperienceLanguage, Partial<ExperienceText>>>;
};

const languageOf = (language: string): ExperienceLanguage | null => {
    const code = language.slice(0, 2).toLowerCase();
    return (EXPERIENCE_LANGUAGES as readonly string[]).includes(code) ? (code as ExperienceLanguage) : null;
};

/** The entry as the visitor reads it: the language's wording field by field, with English behind it. */
export const localiseExperience = (item: Experience, language: string): ExperienceText => {
    const code = languageOf(language);
    const overrides = code ? item.translations?.[code] : undefined;

    return {
        role: overrides?.role || item.role,
        place: overrides?.place || item.place,
        period: overrides?.period || item.period,
        summary: overrides?.summary || item.summary,
    };
};

import experienceJson from './experience.json';

export const experience: Experience[] = experienceJson as Experience[];
