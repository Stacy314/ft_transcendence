import Select from './ui/Select.jsx';
import { useTranslation } from "react-i18next";

export default function LanguageSelector() {
    const { t, i18n } = useTranslation();
    return (
        <Select
            aria-label={t('common.language')}
            value={i18n.language}
            onChange={(event) => i18n.changeLanguage(event.target.value)}
        >
            <option value="en">English</option>
            <option value="et">Eesti</option>
            <option value="de">Deutsch</option>
            <option value="uk">Українська</option>
        </Select>
    );
}