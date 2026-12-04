import type { FunctionComponent } from 'react';

interface ProgressArgs {
    max: number;
    value: number;
}

const ProgressBar: FunctionComponent<ProgressArgs> = ({ max = 100, value = 100 }) => {
    const progress = Math.min(1, Math.max(0, value / max));

    return (
        <div
            className="progressbar"
            role="progressbar"
            aria-valuenow={value}
            aria-valuemin={0}
            aria-valuemax={max}
        >
            <div className="progressbar__fill" style={{ width: `${progress * 100}%` }} />
        </div>
    );
};

export default ProgressBar;
