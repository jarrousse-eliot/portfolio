import { useEffect, useRef } from 'react';
import type { FunctionComponent, ReactNode } from 'react';

interface CollapsibleProps {
    title: string;
    badge?: ReactNode;
    /** `warning` paints the badge yellow: the entry still has something to finish. */
    badgeTone?: 'warning';
    actions?: ReactNode;
    /** Only the entry just added opens itself; every existing one starts folded. */
    defaultOpen?: boolean;
    children: ReactNode;
}

/**
 * One entry of the admin lists. Folded until its summary is clicked, so a tab with a dozen
 * projects stays readable. The move and remove buttons act without folding the entry back.
 *
 * The `open` attribute is left to the browser: React only sets it once, when the entry is the
 * one that was just added. Re-applying it on every render (a controlled attribute) made the
 * panel fold back while a field inside it was being typed in.
 */
const Collapsible: FunctionComponent<CollapsibleProps> = ({
    title,
    badge,
    badgeTone,
    actions,
    defaultOpen = false,
    children,
}) => {
    const panel = useRef<HTMLDetailsElement>(null);

    useEffect(() => {
        if (defaultOpen && panel.current) panel.current.open = true;
    }, [defaultOpen]);

    return (
        <details ref={panel} className="admin-item admin-fold">
            <summary className="admin-item__head admin-fold__summary">
                <span className="admin-item__title">
                    {title}
                    {badge && (
                        <span className={`admin-fold__badge${badgeTone === 'warning' ? ' admin-fold__badge--warning' : ''}`}>
                            {badge}
                        </span>
                    )}
                </span>

                {actions && (
                    <span
                        className="admin-item__actions"
                        onClick={(event) => {
                            // A click inside the summary would fold the entry: the buttons only act.
                            event.preventDefault();
                            event.stopPropagation();
                        }}
                    >
                        {actions}
                    </span>
                )}
            </summary>

            <div className="admin-fold__body">{children}</div>
        </details>
    );
};

export default Collapsible;
