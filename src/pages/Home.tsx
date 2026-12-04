import type { FunctionComponent } from "react";
import { useTranslation } from "react-i18next";
import { tags, technologies } from "../data/projects";
import ProfileCard from "../components/ProfileCard";
import TagContext from "../components/tagContext";

const Home: FunctionComponent = () => {
    const { t } = useTranslation();

    const techSkills = Object.entries(technologies).filter(([, meta]) => meta.mastery !== undefined);
    const softSkills = Object.entries(tags).filter(([, meta]) => meta.mastery !== undefined);

    return (
        <section className="page">
            <ProfileCard />

            <div className="page__section">
                <h1 className="page__title">{t("hello")}</h1>
                <p className="page__lead">{t("title")}</p>
                <p>{t("intro")}</p>
            </div>

            <div className="page__section">
                <h2 className="page__section-title">{t("skills")}</h2>
                <div className="skill-group">
                    <h3>{t("technologies")}</h3>
                    <p className="taglist">
                        {techSkills.map(([key]) => (
                            <TagContext key={key} tag={key}/>
                        ))}
                    </p>
                </div>
                <div className="skill-group">
                    <h3>{t("soft_skills")}</h3>
                    <p className="taglist">
                        {softSkills.map(([key]) => (
                            <TagContext key={key} tag={key}/>
                        ))}
                    </p>
                </div>
            </div>
        </section>
    );
};

export default Home;
