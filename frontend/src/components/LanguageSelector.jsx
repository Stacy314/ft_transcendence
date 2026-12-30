import { useTranslation } from "react-i18next";

export default function LanguageSelector() {
    const { t, i18n } = useTranslation();
    return (
        <select
            className="rounded-lg border border-border bg-surface px-2 py-1 text-foreground [color-scheme:light] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
            aria-label={t('common.language')}
            value={i18n.language}
            onChange={(event) => i18n.changeLanguage(event.target.value)}
        >
            <option className="bg-surface text-foreground" value="en">English</option>
            <option className="bg-surface text-foreground" value="et">Eesti</option>
            <option className="bg-surface text-foreground" value="de">Deutsch</option>
            <option className="bg-surface text-foreground" value="uk">Українська</option>
        </select>
    );
}