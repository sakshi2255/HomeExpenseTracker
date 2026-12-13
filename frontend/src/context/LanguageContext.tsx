import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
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
  const manuallySetRef = useRef(false);

  useEffect(() => {
    tokenStorage.getLanguage().then((saved) => {
      if (saved && !manuallySetRef.current) {
        setLangState(saved);
      }
    });
  }, []);

  const setLanguage = useCallback(async (lang: SupportedLanguage) => {
    manuallySetRef.current = true;
    setLangState(lang);
    await tokenStorage.setLanguage(lang);
  }, []);

  const t = useCallback(
    (key: TranslationKey): string => {
      return translations[language][key] ?? translations.en[key] ?? key;
    },
    [language],
  );

  const value = useMemo(() => ({ language, setLanguage, t }), [language, setLanguage, t]);

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  return useContext(LanguageContext);
}
