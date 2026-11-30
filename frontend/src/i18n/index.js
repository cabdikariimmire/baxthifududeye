import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import arTranslations from './locales/ar.json';
import enTranslations from './locales/en.json';

const LANGUAGE_KEY = 'app_language';
const initialLang = localStorage.getItem(LANGUAGE_KEY) || localStorage.getItem('admin_language_pref') || 'ar';
const sanitizedLang = initialLang === 'en' ? 'en' : 'ar';

// Ensure HTML attributes match language direction immediately
const updateDocumentDirection = (lang) => {
  const dir = lang === 'ar' ? 'rtl' : 'ltr';
  document.documentElement.dir = dir;
  document.documentElement.lang = lang;
  if (document.body) {
    document.body.dir = dir;
  }
};

updateDocumentDirection(sanitizedLang);

i18n
  .use(initReactI18next)
  .init({
    resources: {
      ar: { translation: arTranslations },
      en: { translation: enTranslations }
    },
    lng: sanitizedLang,
    fallbackLng: 'ar',
    interpolation: {
      escapeValue: false
    }
  });

i18n.on('languageChanged', (lng) => {
  const safeLng = lng === 'en' ? 'en' : 'ar';
  localStorage.setItem(LANGUAGE_KEY, safeLng);
  localStorage.setItem('admin_language_pref', safeLng);
  updateDocumentDirection(safeLng);
});

export const setAppLanguage = (lang) => {
  const target = lang === 'en' ? 'en' : 'ar';
  localStorage.setItem(LANGUAGE_KEY, target);
  localStorage.setItem('admin_language_pref', target);
  updateDocumentDirection(target);
  i18n.changeLanguage(target);
};

export default i18n;
