import React, { createContext, useContext, useEffect, useState } from 'react';
import { getT } from '../lib/i18n';

const ThemeLangContext = createContext(null);

export function ThemeLangProvider({ children }) {
  const [lang, setLang] = useState(() => localStorage.getItem('impact_lang') || 'ar');
  const [theme, setTheme] = useState(() => localStorage.getItem('impact_theme') || 'light');

  useEffect(() => {
    localStorage.setItem('impact_lang', lang);
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  }, [lang]);

  useEffect(() => {
    localStorage.setItem('impact_theme', theme);
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  const toggleLang = () => setLang((prev) => (prev === 'ar' ? 'en' : 'ar'));
  const toggleTheme = () => setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  const t = getT(lang);

  return (
    <ThemeLangContext.Provider value={{ lang, setLang, toggleLang, theme, setTheme, toggleTheme, t }}>
      {children}
    </ThemeLangContext.Provider>
  );
}

export const useThemeLang = () => useContext(ThemeLangContext);
