import React, { createContext, useContext, useEffect, useState } from 'react';
import { SupportedLanguage, TranslationKey, translations } from '../constants/i18n';
import { tokenStorage } from '../services/storage.service';

interface LanguageContextValue {
  language: SupportedLanguage;
  setLanguage: (lang: SupportedLanguage) => Promise<void>;
  t: (key: TranslationKey) => string;
}

const LanguageContext = createContext<LanguageContextValue>({
  language: 'en',
  setLanguage: async () => undefined,
  t: (key) => translations.en[key],
});

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [language, setLangState] = useState<SupportedLanguage>('en');

  useEffect(() => {
    tokenStorage.getLanguage().then((saved) => {
      if (saved) setLangState(saved);
    });
  }, []);

  const setLanguage = async (lang: SupportedLanguage) => {
    setLangState(lang);
    await tokenStorage.setLanguage(lang);
  };

  const t = (key: TranslationKey): string => {
    return translations[language][key] ?? translations.en[key] ?? key;
  };

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  return useContext(LanguageContext);
}
