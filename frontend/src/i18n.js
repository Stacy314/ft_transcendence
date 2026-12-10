import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

import en from './locales/en.json';
import de from './locales/de.json';
import uk from './locales/uk.json';
import et from './locales/et.json';

i18n
    .use(initReactI18next)
    .init({
        resources: {
            en: { translation: en },
            de: { translation: de },
            uk: { translation: uk },
            et: { translation: et },
        },
        lng: 'et',
        fallbackLng: 'en',
        supportedLngs: ['en', 'de', 'uk', 'et'],
        interpolation: {
            escapeValue: false,
        },
    });

export default i18n;