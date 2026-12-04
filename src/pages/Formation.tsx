import type { FunctionComponent } from "react";
import { useTranslation } from "react-i18next";
import TagContext from "../components/tagContext";
import { formations } from "../data/formations";

const Formation: FunctionComponent = () => {
    const { t } = useTranslation();

    return (
        <section className="page">
            <h1 className="page__title">{t("formations.title")}</h1>

            <ol className="timeline">
                {formations.map((formation, index) => {
                    const degreeKey = formation.degree.replace(/\s+/g, "").replace(/-/g, "");

                    return (
                        <li className="timeline__item" key={`${formation.school}-${formation.degree}-${index}`}>
                            <div className="timeline__content">
                                <h2 className="timeline__degree">
                                    {t(`formations.degrees.${degreeKey}`, { defaultValue: formation.degree })}
                                </h2>
                                <a
                                    className="timeline__school"
                                    href={formation.link}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                >
                                    {formation.school}
                                </a>
                                <p className="timeline__year">{formation.year}</p>
                                {formation.skills.length > 0 && (
                                    <p className="taglist">
                                        {formation.skills.map((skill) => (
                                            <TagContext key={`${formation.school}-${skill}`} tag={skill}/>
                                        ))}
                                    </p>
                                )}
                            </div>
                            <div className="timeline__rail" aria-hidden="true">
                                <span className="timeline__dot"/>
                            </div>
                        </li>
                    );
                })}
            </ol>
        </section>
    );
};

export default Formation;
