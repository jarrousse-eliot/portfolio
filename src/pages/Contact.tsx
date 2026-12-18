import type { FunctionComponent } from "react";
import { useTranslation } from "react-i18next";
import Icon from "../components/Icon";
import { usePageMeta } from "../components/usePageMeta";
import ProfileCard from "../components/ProfileCard";
import { mailHref, phoneHref, profile } from "../data/profile";

const Contact: FunctionComponent = () => {
    const { t } = useTranslation();
    usePageMeta(t("nav.contact"), t("meta.contact"));

    return (
        <section className="page">
            <h1 className="page__title">{t("nav.contact")}</h1>
            <ProfileCard />

            <ul className="contact-list">
                <li>
                    <Icon name="envelope"/>
                    <a href={mailHref}>{profile.email}</a>
                </li>
                <li>
                    <Icon name="phone"/>
                    <a href={phoneHref}>{profile.phone}</a>
                </li>
                <li>
                    <Icon name="github"/>
                    <a href="https://github.com/jarrousse-eliot" target="_blank" rel="noopener noreferrer">
                        jarrousse-eliot
                    </a>
                </li>
                <li>
                    <Icon name="linkedin"/>
                    <a href="https://linkedin.com/in/eliot-jarrousse/" target="_blank" rel="noopener noreferrer">
                        eliot-jarrousse
                    </a>
                </li>
            </ul>
        </section>
    );
};

export default Contact;
