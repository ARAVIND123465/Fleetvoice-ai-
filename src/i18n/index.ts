import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import { localeResources } from './locales';

if (!i18n.isInitialized) {
  void i18n.use(initReactI18next).init({
    resources: localeResources,
    lng: 'en',
    fallbackLng: 'en',
    interpolation: {
      escapeValue: false,
    },
  });
}

export default i18n;
