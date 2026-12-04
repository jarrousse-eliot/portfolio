import type { FunctionComponent } from 'react';
import { Link } from 'react-router-dom';

const LOGO = `${import.meta.env.BASE_URL}logo.svg`;

interface BrandProps {
    onNavigate?: () => void;
}

const Brand: FunctionComponent<BrandProps> = ({ onNavigate }) => (
    <Link to="/" className="brand" onClick={onNavigate} aria-label="Eliot Jarrousse">
        <img className="brand__mark" src={LOGO} alt="" />
        <span className="brand__text">
            <span className="brand__first">Eliot</span>
            <span className="brand__last">JARROUSSE</span>
        </span>
    </Link>
);

export default Brand;
