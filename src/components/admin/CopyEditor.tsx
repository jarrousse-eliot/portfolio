import { useState } from 'react';
import type { FunctionComponent } from 'react';
import type { CopyTree, Language } from '../../github/content';
import Collapsible from './Collapsible';
import { TextField } from './fields';
import {
    deleteLeaf,
    groupPaths,
    groupTitle,
    leafPaths,
    missingLanguages,
    missingPaths,
    readLeaf,
    splitPath,
    writeLeaf,
} from './copyTree';
import { LanguageTabs, WarningMark } from './translations';

interface CopyGroupProps {
    title: string;
    paths: string[];
    tree: CopyTree;
    english: CopyTree;
    language: Language;
    onChange: (path: string, value: string) => void;
}

/** One section of the locale file: its texts, with the English wording behind the empty ones. */
const CopyGroup: FunctionComponent<CopyGroupProps> = ({ title, paths, tree, english, language, onChange }) => {
    const missing = missingPaths(tree, paths).length;

    return (
        <Collapsible
            title={title}
            badge={
                missing > 0 ? (
                    <>
                        <WarningMark label={`${missing} text${missing === 1 ? '' : 's'} missing`} />
                        <span>{missing} missing</span>
                    </>
                ) : undefined
            }
            badgeTone="warning"
        >
            {paths.map((path) => {
                const englishText = readLeaf(english, path) ?? '';

                return (
                    <TextField
                        key={path}
                        label={splitPath(path).label}
                        value={readLeaf(tree, path) ?? ''}
                        onChange={(value) => onChange(path, value)}
                        placeholder={language === 'en' ? undefined : englishText}
                        multiline={englishText.length > 70}
                        rows={4}
                        hint={path}
                    />
                );
            })}
        </Collapsible>
    );
};

interface CopyEditorProps {
    copy: Record<Language, CopyTree>;
    onCopyChange: (copy: Record<Language, CopyTree>) => void;
}

const CopyEditor: FunctionComponent<CopyEditorProps> = ({ copy, onCopyChange }) => {
    const [language, setLanguage] = useState<Language>('en');

    /* English is the base: a text it has and another language does not is a text to translate. */
    const copyPaths = leafPaths(copy.en);
    const missing = missingLanguages(copy, copyPaths);

    /** Clearing a translation removes the key, so the visitor reads the English text instead of a blank. */
    const setLeaf = (tree: CopyTree, path: string, value: string): CopyTree =>
        value.trim() === '' && language !== 'en' ? deleteLeaf(tree, path) : writeLeaf(tree, path, value);

    return (
        <div>
            <p className="admin-hint">
                The wording of the site itself: headings, intros, navigation and menu labels, the legal notice. One tab per
                language — a yellow triangle marks a language still missing text, which the site fills with the English wording.
                The label of each skill, type and category lives in the <strong>Skills &amp; technologies</strong> tab.
            </p>

            <LanguageTabs label="Site text" active={language} missing={missing} onChange={setLanguage} />

            <section className="admin-card">
                <h2 className="admin-card__title">Page copy</h2>
                <p className="admin-hint">
                    <code>src/locales/{language}/common.json</code>
                </p>

                {groupPaths(copyPaths).map(({ group, paths }) => (
                    <CopyGroup
                        key={group || 'general'}
                        title={groupTitle(group)}
                        paths={paths}
                        tree={copy[language]}
                        english={copy.en}
                        language={language}
                        onChange={(path, value) => onCopyChange({ ...copy, [language]: setLeaf(copy[language], path, value) })}
                    />
                ))}
            </section>
        </div>
    );
};

export default CopyEditor;
