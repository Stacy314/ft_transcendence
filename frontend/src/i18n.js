import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import resourcesToBackend from 'i18next-resources-to-backend';

let savedLanguage = 'en';

try {
    savedLanguage = localStorage.getItem('language') || 'en';
} catch {
    // Browser storage unavailable. Use default language.
}


i18n.on('languageChanged', (language) => {
    document.documentElement.lang = language;
    try {
        localStorage.setItem('language', language);
    } catch {
        // Browser storage unavailable. Keep default language.
    }
});

i18n
    .use(
        resourcesToBackend((language) =>
            import(`./locales/${language}.json`)
        )
    )
    .use(initReactI18next)
    .init({
        lng: savedLanguage,
        fallbackLng: 'en',
        supportedLngs: ['en', 'de', 'uk', 'et'],
        load: 'languageOnly',
        ns: ['translation'],
        defaultNS: 'translation',
        interpolation: {
            escapeValue: false,
        },
    });

export default i18n;