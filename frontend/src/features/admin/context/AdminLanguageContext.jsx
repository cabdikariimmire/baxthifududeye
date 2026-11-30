import React, { createContext, useContext, useState, useEffect } from 'react';
import i18n, { setAppLanguage } from '../../../i18n';

const AdminLanguageContext = createContext(null);

const ADMIN_LANG_KEY = 'admin_language_pref';

export const AdminLanguageProvider = ({ children }) => {
  const [lang, setLangState] = useState(() => {
    const stored = localStorage.getItem(ADMIN_LANG_KEY) || localStorage.getItem('app_language') || i18n.language || 'ar';
    return stored === 'en' ? 'en' : 'ar';
  });

  const isRtl = lang === 'ar';

  const setLang = (newLang) => {
    const safeLang = newLang === 'en' ? 'en' : 'ar';
    setLangState(safeLang);
    setAppLanguage(safeLang);
  };

  useEffect(() => {
    const handleLanguageChanged = (newLng) => {
      const safeLng = newLng === 'en' ? 'en' : 'ar';
      setLangState(safeLng);
    };

    i18n.on('languageChanged', handleLanguageChanged);
    return () => {
      i18n.off('languageChanged', handleLanguageChanged);
    };
  }, []);

  // Helper dictionary translator: t('English Text', 'النص العربي')
  const t = (enText, arText) => {
    return isRtl ? (arText || enText) : enText;
  };

  return (
    <AdminLanguageContext.Provider value={{ lang, isRtl, setLang, t }}>
      {children}
    </AdminLanguageContext.Provider>
  );
};

export const useAdminLang = () => {
  const context = useContext(AdminLanguageContext);
  if (!context) {
    return {
      lang: 'ar',
      isRtl: true,
      setLang: () => {},
      t: (enText, arText) => arText || enText
    };
  }
  return context;
};

export default AdminLanguageContext;
