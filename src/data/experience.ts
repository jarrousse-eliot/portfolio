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
    summary: string;
    skills: string[];
};

import experienceJson from './experience.json';

export const experience: Experience[] = experienceJson as Experience[];
