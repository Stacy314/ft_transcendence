import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import resourcesToBackend from 'i18next-resources-to-backend';

i18n
    .use(
        resourcesToBackend((language) =>
            import(`./locales/${language}.json`)
        )
    )
    .use(initReactI18next)
    .init({
        lng: 'en',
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