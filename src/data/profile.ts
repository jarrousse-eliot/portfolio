export type Profile = {
    name: string;
    phone: string;
    email: string;
};

import profileJson from './profile.json';

export const profile: Profile = profileJson as Profile;

/** `+33 7 49 92 19 95` -> `+33749921995`, for tel: links. */
export const phoneHref = `tel:${profile.phone.replace(/[^\d+]/g, '')}`;
export const mailHref = `mailto:${profile.email}`;
