import { createContext, useContext, useState, useEffect } from 'react';
import type { ReactNode } from 'react';
import { translations, languages } from '../i18n/translations';
import type { Language } from '../types';
import { useAuth } from './AuthContext';

interface TranslationContextType {
  currentLanguage: string;
  t: (key: string) => string;
  languages: Language[];
  setLanguage: (language: string) => void;
}

const TranslationContext = createContext<TranslationContextType | null>(null);

export const useTranslation = () => {
  const context = useContext(TranslationContext);
  if (!context) {
    throw new Error('useTranslation must be used within a TranslationProvider');
  }
  return context;
};

export const TranslationProvider = ({ children }: { children: ReactNode }) => {
  const auth = useAuth();
  const [currentLanguage, setCurrentLanguage] = useState('hi');

  useEffect(() => {
    if (auth.profile?.preferred_language) {
      setCurrentLanguage(auth.profile.preferred_language);
    } else {
      const savedLanguage = localStorage.getItem('preferred_language');
      if (savedLanguage && translations[savedLanguage]) {
        setCurrentLanguage(savedLanguage);
      }
    }
  }, [auth.profile?.preferred_language]);

  const setLanguage = (language: string) => {
    setCurrentLanguage(language);
    localStorage.setItem('preferred_language', language);
  };

  const t = (key: string) => {
    const langTranslations = translations[currentLanguage as keyof typeof translations];
    if (!langTranslations) {
      return key;
    }
    return langTranslations[key] || translations.en[key] || key;
  };

  return (
    <TranslationContext.Provider value={{
      currentLanguage,
      t,
      languages,
      setLanguage,
    }}>
      {children}
    </TranslationContext.Provider>
  );
};
