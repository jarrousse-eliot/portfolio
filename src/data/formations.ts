export type FormationText = {
    degree: string;
};

/** Languages a formation carries its own wording for; English is the base of the entry. */
export const FORMATION_LANGUAGES = ['fr', 'de'] as const;
export type FormationLanguage = (typeof FORMATION_LANGUAGES)[number];

export type Formation = {
    degree: string;
    school: string;
    year: string;
    logo: string;
    link: string;
    skills: string[];
    /** Wording of the entry in another language; a field left out falls back to the English one. */
    translations?: Partial<Record<FormationLanguage, Partial<FormationText>>>;
};

const languageOf = (language: string): FormationLanguage | null => {
    const code = language.slice(0, 2).toLowerCase();
    return (FORMATION_LANGUAGES as readonly string[]).includes(code) ? (code as FormationLanguage) : null;
};

/** The entry as the visitor reads it: the language's wording field by field, with English behind it. */
export const localiseFormation = (item: Formation, language: string): FormationText => {
    const code = languageOf(language);
    const overrides = code ? item.translations?.[code] : undefined;

    return {
        degree: overrides?.degree || item.degree,
    };
};

import formationJson from './formations.json';

export const formations: Formation[] = formationJson as Formation[];
