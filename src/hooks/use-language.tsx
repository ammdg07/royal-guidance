import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { LANGUAGE_STORAGE_KEY, directionOf, resolveLanguage, translate, type Language, type TranslationKey } from "@/lib/translations";

const readStored = (): Language => { try { return resolveLanguage(window.localStorage.getItem(LANGUAGE_STORAGE_KEY)); } catch { return "ar"; } };
const apply = (language: Language) => { document.documentElement.lang = language; document.documentElement.dir = directionOf(language); };
type Translate = (key: TranslationKey, values?: Record<string, string | number>) => string;
const LanguageContext = createContext<{ lang: Language; dir: "rtl" | "ltr"; setLang: (language: Language) => void; t: Translate }>({
  lang: "ar", dir: "rtl", setLang: () => {}, t: (key, values) => translate("ar", key, values),
});

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLanguage] = useState<Language>(() => { const initial = readStored(); apply(initial); return initial; });
  useEffect(() => { apply(lang); }, [lang]);
  const setLang = useCallback((language: Language) => {
    try { window.localStorage.setItem(LANGUAGE_STORAGE_KEY, language); } catch { /* blocked storage: the choice still applies for this visit */ }
    setLanguage(language);
  }, []);
  const t = useCallback<Translate>((key, values) => translate(lang, key, values), [lang]);
  return <LanguageContext.Provider value={{ lang, dir: directionOf(lang), setLang, t }}>{children}</LanguageContext.Provider>;
}
export const useLanguage = () => useContext(LanguageContext);
