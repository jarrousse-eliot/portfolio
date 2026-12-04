import type { FunctionComponent } from "react";
import { useTranslation } from "react-i18next";

const Blog: FunctionComponent = () => {
    const { t } = useTranslation();

    return (
        <section className="page">
            <h1 className="page__title">{t("nav.blog")}</h1>
            <p className="page__lead">{t("blog.intro")}</p>
            <div className="empty-card">{t("blog.empty")}</div>
        </section>
    );
};

export default Blog;
