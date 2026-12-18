import { useEffect } from 'react';

export const SITE_NAME = 'Eliot Jarrousse';

const setDescription = (description: string) => {
    let tag = document.head.querySelector<HTMLMetaElement>('meta[name="description"]');

    if (!tag) {
        tag = document.createElement('meta');
        tag.name = 'description';
        document.head.appendChild(tag);
    }

    tag.content = description;
};

/** Sets the browser tab title and the description search engines show under the page. */
export const usePageMeta = (title: string | null, description: string) => {
    useEffect(() => {
        document.title = title ? `${title} — ${SITE_NAME}` : `${SITE_NAME} — Portfolio`;
        setDescription(description);
    }, [title, description]);
};
