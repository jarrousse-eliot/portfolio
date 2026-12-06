import type { FunctionComponent } from 'react';
import { useTranslation } from 'react-i18next';
import { mailHref, phoneHref, profile } from '../data/profile';
import { resolveAsset } from '../data/assets';

const LOGO = `${import.meta.env.BASE_URL}logo.svg`;

const ProfileCard: FunctionComponent = () => {
    const { t } = useTranslation();

    return (
        <article className="profile-card">
            <div className="profile-card__top">
                <div className={`profile-card__photo${profile.photo ? ' profile-card__photo--picture' : ''}`} aria-hidden="true">
                    <img
                        src={profile.photo ? resolveAsset(profile.photo) : LOGO}
                        alt={profile.photo ? profile.photoAlt || profile.name : ''}
                    />
                </div>
                <div className="profile-card__info">
                    <p className="profile-card__name">{profile.name}</p>
                    <a className="profile-card__line" href={phoneHref}>{profile.phone}</a>
                    <a className="profile-card__line" href={mailHref}>{profile.email}</a>
                    <p className="profile-card__role">{t('profile.role')}</p>
                </div>
            </div>
            <a className="profile-card__banner" href={mailHref}>
                <span>{t('profile.open_to_work')}</span>
                <i className="fa-solid fa-arrow-up-right-from-square" aria-hidden="true" />
            </a>
        </article>
    );
};

export default ProfileCard;
