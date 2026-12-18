import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { LANGUAGES, TRANSLATIONS } from '../i18n/translations.js';

const STORAGE_KEY = 'parksmart_lang';
const LanguageContext = createContext(null);

export function LanguageProvider({ children }) {
  const [language, setLanguageState] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved && TRANSLATIONS[saved]) return saved;
    } catch {
      // Ignore storage access errors
    }
    return 'en';
  });

  useEffect(() => {
    document.documentElement.lang = language;
    try {
      localStorage.setItem(STORAGE_KEY, language);
    } catch {
      // Ignore storage write errors
    }
  }, [language]);

  const setLanguage = useCallback((code) => {
    if (TRANSLATIONS[code]) {
      setLanguageState(code);
    }
  }, []);

  const t = useCallback(
    (key) => TRANSLATIONS[language]?.[key] ?? TRANSLATIONS.en[key] ?? key,
    [language]
  );

  const activeLanguageMeta =
    LANGUAGES.find((item) => item.code === language) || LANGUAGES[0];

  return (
    <LanguageContext.Provider
      value={{ language, setLanguage, t, activeLanguageMeta, languages: LANGUAGES }}
    >
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
}
