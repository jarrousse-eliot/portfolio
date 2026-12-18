import type { FunctionComponent } from "react";
import { useTranslation } from "react-i18next";
import { usePageMeta } from "../components/usePageMeta";

const Work: FunctionComponent = () => {
    const { t } = useTranslation();
    usePageMeta(t("nav.work"), t("meta.work"));

    return (
        <section className="page">
            <h1 className="page__title">{t("nav.work")}</h1>
            <p className="page__lead">{t("work.intro")}</p>
            <div className="empty-card">{t("work.empty")}</div>
        </section>
    );
};

export default Work;
