import { useState } from 'react';
import type { FunctionComponent, ReactNode } from 'react';

interface CollapsibleProps {
    title: string;
    badge?: ReactNode;
    actions?: ReactNode;
    /** Only the entry just added opens itself; every existing one starts folded. */
    defaultOpen?: boolean;
    children: ReactNode;
}

/**
 * One entry of the admin lists. Folded until its summary is clicked, so a tab with a dozen
 * projects stays readable. The move and remove buttons act without folding the entry back.
 */
const Collapsible: FunctionComponent<CollapsibleProps> = ({ title, badge, actions, defaultOpen = false, children }) => {
    const [open, setOpen] = useState(defaultOpen);

    return (
        <details className="admin-item admin-fold" open={open} onToggle={(event) => setOpen(event.currentTarget.open)}>
            <summary className="admin-item__head admin-fold__summary">
                <span className="admin-item__title">
                    {title}
                    {badge && <span className="admin-fold__badge">{badge}</span>}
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
