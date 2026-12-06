import { useState } from 'react';
import type { FunctionComponent } from 'react';
import type { Language, ProjectLocale } from '../../github/content';
import type { Experience, ExperienceText } from '../../data/experience';
import type { Project } from '../../data/projects';
import Collapsible from './Collapsible';
import { TextField } from './fields';
import { LANG_LABELS, missingExperienceLanguages, missingProjectLanguages } from './translationStatus';
import { LanguageTabs, WarningMark } from './translations';

interface TranslationsEditorProps {
    projects: Project[];
    locales: Record<Language, ProjectLocale>;
    experience: Experience[];
    onLocalesChange: (locales: Record<Language, ProjectLocale>) => void;
    onExperienceChange: (experience: Experience[]) => void;
}

/** Turns the missing languages of an entry into the small pill shown on its folded summary. */
const missingBadge = (missing: Language[]) =>
    missing.length === 0
        ? undefined
        : (
            <>
                <WarningMark label="Translation incomplete"/>
                <span>{missing.map((language) => LANG_LABELS[language]).join(' · ')}</span>
            </>
        );

const TranslationsEditor: FunctionComponent<TranslationsEditorProps> = ({
    projects,
    locales,
    experience,
    onLocalesChange,
    onExperienceChange,
}) => {
    const [active, setActive] = useState<Record<string, Language>>({});

    const languageOf = (key: string): Language => active[key] ?? 'en';
    const open = (key: string, language: Language) => setActive({ ...active, [key]: language });

    const setProjectText = (language: Language, title: string, field: 'name' | 'description', value: string) => {
        const entries = locales[language];
        const current = entries[title] ?? { name: '', description: '' };
        onLocalesChange({ ...locales, [language]: { ...entries, [title]: { ...current, [field]: value } } });
    };

    const setExperienceText = (index: number, language: Language, field: keyof ExperienceText, value: string) => {
        onExperienceChange(
            experience.map((item, position) => {
                if (position !== index) return item;

                // English is the entry itself; French and German ride along in `translations`.
                if (language === 'en') return { ...item, [field]: value };

                const current = item.translations?.[language] ?? {};
                return { ...item, translations: { ...item.translations, [language]: { ...current, [field]: value } } };
            })
        );
    };

    return (
        <div>
            <p className="admin-hint">
                Every text a visitor reads in another language is edited here, one tab per language. A yellow triangle marks a
                language that is still missing a field; the site falls back to English there.
            </p>

            <section className="admin-card">
                <h2 className="admin-card__title">Projects</h2>
                <p className="admin-hint">Name and description, as shown on the projects page and the home cards.</p>

                {projects.map((project, index) => {
                    const key = `project-${index}`;
                    const language = languageOf(key);
                    const missing = missingProjectLanguages(locales, project.title);
                    const text = locales[language][project.title];

                    return (
                        <Collapsible
                            key={key}
                            title={project.title || '(untitled project)'}
                            badge={missingBadge(missing)}
                            badgeTone="warning"
                        >
                            <LanguageTabs
                                label={project.title}
                                active={language}
                                missing={missing}
                                onChange={(next) => open(key, next)}
                            />

                            <div className="admin-grid admin-grid--2">
                                <TextField
                                    label="Name"
                                    value={text?.name ?? ''}
                                    onChange={(value) => setProjectText(language, project.title, 'name', value)}
                                />
                                <TextField
                                    label="Description"
                                    value={text?.description ?? ''}
                                    onChange={(value) => setProjectText(language, project.title, 'description', value)}
                                    multiline
                                    rows={4}
                                />
                            </div>
                        </Collapsible>
                    );
                })}
            </section>

            <section className="admin-card">
                <h2 className="admin-card__title">Experience</h2>
                <p className="admin-hint">
                    Role, place, period and summary of each entry. The company, the logo and the dates that sort the
                    timeline are not translated; they stay in the Experience tab.
                </p>

                {experience.map((item, index) => {
                    const key = `experience-${index}`;
                    const language = languageOf(key);
                    const missing = missingExperienceLanguages(item);
                    const text = language === 'en' ? item : item.translations?.[language];

                    return (
                        <Collapsible
                            key={key}
                            title={`${item.company || '(new experience)'} — ${item.role}`}
                            badge={missingBadge(missing)}
                            badgeTone="warning"
                        >
                            <LanguageTabs
                                label={item.company || item.role}
                                active={language}
                                missing={missing}
                                onChange={(next) => open(key, next)}
                            />

                            <div className="admin-grid admin-grid--2">
                                <TextField
                                    label="Role"
                                    value={text?.role ?? ''}
                                    onChange={(value) => setExperienceText(index, language, 'role', value)}
                                />
                                <TextField
                                    label="Place"
                                    value={text?.place ?? ''}
                                    onChange={(value) => setExperienceText(index, language, 'place', value)}
                                />
                                <TextField
                                    label="Period (shown)"
                                    value={text?.period ?? ''}
                                    onChange={(value) => setExperienceText(index, language, 'period', value)}
                                    placeholder={language === 'en' ? 'April – August 2026' : item.period}
                                />
                            </div>

                            <TextField
                                label="Summary"
                                value={text?.summary ?? ''}
                                onChange={(value) => setExperienceText(index, language, 'summary', value)}
                                multiline
                                rows={4}
                            />
                        </Collapsible>
                    );
                })}
            </section>
        </div>
    );
};

export default TranslationsEditor;
