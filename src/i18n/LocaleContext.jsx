import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  normalizeAnatomyLanguage,
  normalizeUiLanguage,
  readStoredAnatomyLanguage,
  readStoredShowLatinSubtitle,
  readStoredUiLanguage,
  STORAGE_KEYS,
} from './localeHelpers';
import { translations } from './translations';
import { LocaleContext } from './useLocale';

export function LocaleProvider({ children }) {
  const [uiLanguage, setUiLanguageState] = useState(() =>
    readStoredUiLanguage(window.localStorage, navigator.languages),
  );
  const [chosenAnatomyLanguage, setAnatomyLanguageState] = useState(() =>
    readStoredAnatomyLanguage(),
  );
  const anatomyLanguage = chosenAnatomyLanguage ?? uiLanguage;
  const [showLatinSubtitle, setShowLatinSubtitleState] = useState(() =>
    readStoredShowLatinSubtitle(),
  );

  const setUiLanguage = useCallback((next) => {
    const normalized = normalizeUiLanguage(next);
    setUiLanguageState(normalized);
    try {
      window.localStorage.setItem(STORAGE_KEYS.uiLanguage, normalized);
    } catch {
      // ignore storage errors
    }
  }, []);

  const setAnatomyLanguage = useCallback((next) => {
    const normalized = normalizeAnatomyLanguage(next);
    setAnatomyLanguageState(normalized);
    try {
      window.localStorage.setItem(STORAGE_KEYS.anatomyLanguage, normalized);
    } catch {
      // ignore storage errors
    }
  }, []);

  const toggleLatinSubtitle = useCallback(() => {
    setShowLatinSubtitleState((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(STORAGE_KEYS.showLatinSubtitle, String(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  }, []);

  useEffect(() => {
    document.documentElement.lang = uiLanguage === 'en' ? 'en' : 'pt-BR';
  }, [uiLanguage]);

  const value = useMemo(
    () => ({
      uiLanguage,
      anatomyLanguage,
      showLatinSubtitle,
      setUiLanguage,
      setAnatomyLanguage,
      toggleLatinSubtitle,
      t: translations[uiLanguage] ?? translations.pt,
    }),
    [
      anatomyLanguage,
      setAnatomyLanguage,
      setUiLanguage,
      showLatinSubtitle,
      toggleLatinSubtitle,
      uiLanguage,
    ],
  );

  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
}
