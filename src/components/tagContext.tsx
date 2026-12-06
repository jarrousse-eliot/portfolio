import { useEffect, useRef, useState } from 'react';
import type { FunctionComponent } from 'react';
import { useTranslation } from 'react-i18next';
import { tags, technologies } from '../data/projects.ts';
import ProgressBar from './ProgressBar';

interface TagProps {
    tag: string;
}

const TagContext: FunctionComponent<TagProps> = ({ tag }) => {
    const { t } = useTranslation();
    const [open, setOpen] = useState(false);
    const wrapper = useRef<HTMLSpanElement>(null);
    const meta = tags[tag] ?? technologies[tag];

    useEffect(() => {
        if (!open) return;

        const onPointerDown = (event: MouseEvent) => {
            if (wrapper.current && !wrapper.current.contains(event.target as Node)) setOpen(false);
        };
        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') setOpen(false);
        };

        document.addEventListener('mousedown', onPointerDown);
        document.addEventListener('keydown', onKeyDown);

        return () => {
            document.removeEventListener('mousedown', onPointerDown);
            document.removeEventListener('keydown', onKeyDown);
        };
    }, [open]);

    if (!meta) {
        return <span className="techno techno--plain">{tag}</span>;
    }

    return (
        <span className="tag" ref={wrapper}>
            <button type="button" className="techno" onClick={() => setOpen((value) => !value)} aria-expanded={open}>
                {t(tag, { ns: 'tags' })}
            </button>
            {open && (
                <span className="tag-popover" role="dialog" aria-label={meta.name}>
                    <span className="tag-popover__head">
                        <strong>{meta.name}</strong>
                        {meta.category !== undefined && (
                            <em>{`{${t(`category.${meta.category}`, { ns: 'tags', defaultValue: meta.category })}}`}</em>
                        )}
                    </span>
                    <span className="tag-popover__type">{t(`type.${meta.type}`, { ns: 'tags' })}</span>
                    {meta.mastery !== undefined && (
                        <span className="tag-popover__mastery">
                            <span className="label">{t('mastery')}</span>
                            <ProgressBar max={10} value={meta.mastery} />
                            <span className="tag-popover__score">{meta.mastery}/10</span>
                        </span>
                    )}
                </span>
            )}
        </span>
    );
};

export default TagContext;
