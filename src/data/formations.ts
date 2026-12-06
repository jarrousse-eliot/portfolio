import degreesJson from './degrees.json';
import formationJson from './formations.json';

/** A degree of the timeline, wording included; formations pick one by `id`. */
export type Degree = {
    id: string;
    en: string;
    fr: string;
    de: string;
};

export const DEGREE_LANGUAGES = ['en', 'fr', 'de'] as const;
export type DegreeLanguage = (typeof DEGREE_LANGUAGES)[number];

export type Formation = {
    /** A `Degree['id']` from the degree list. */
    degree: string;
    school: string;
    year: string;
    logo: string;
    /** Describes the logo; the school name is used when it is empty. */
    logoAlt?: string;
    link: string;
    skills: string[];
};

export const degrees: Degree[] = degreesJson as Degree[];

/** The degree a formation refers to; `undefined` when the list no longer has it. */
export const degreeById = (id: string): Degree | undefined => degrees.find((degree) => degree.id === id);

/** The degree as the visitor reads it: the language's wording, with English and then the id behind it. */
export const degreeLabel = (id: string, language: string): string => {
    const degree = degreeById(id);
    if (!degree) return id;

    const code = language.slice(0, 2).toLowerCase();
    const key = (DEGREE_LANGUAGES as readonly string[]).includes(code) ? (code as DegreeLanguage) : 'en';

    return degree[key].trim() || degree.en.trim() || id;
};

export const formations: Formation[] = formationJson as Formation[];
