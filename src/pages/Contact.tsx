import type { FunctionComponent } from "react";
import { useTranslation } from "react-i18next";
import ProfileCard from "../components/ProfileCard";
import { mailHref, phoneHref, profile } from "../data/profile";

const Contact: FunctionComponent = () => {
    const { t } = useTranslation();

    return (
        <section className="page">
            <h1 className="page__title">{t("nav.contact")}</h1>
            <ProfileCard />

            <ul className="contact-list">
                <li>
                    <i className="fa-solid fa-envelope" aria-hidden="true"/>
                    <a href={mailHref}>{profile.email}</a>
                </li>
                <li>
                    <i className="fa-solid fa-phone" aria-hidden="true"/>
                    <a href={phoneHref}>{profile.phone}</a>
                </li>
                <li>
                    <i className="fa-brands fa-github" aria-hidden="true"/>
                    <a href="https://github.com/jarrousse-eliot" target="_blank" rel="noopener noreferrer">
                        jarrousse-eliot
                    </a>
                </li>
                <li>
                    <i className="fa-brands fa-linkedin" aria-hidden="true"/>
                    <a href="https://linkedin.com/in/eliot-jarrousse/" target="_blank" rel="noopener noreferrer">
                        eliot-jarrousse
                    </a>
                </li>
            </ul>
        </section>
    );
};

export default Contact;
