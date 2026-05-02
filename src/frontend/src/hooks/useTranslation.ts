import en from "@/i18n/en.json";
import { useAppStore } from "@/store/useAppStore";
import type { Language } from "@/types";
import { useEffect, useRef } from "react";

type DeepStringRecord = { [key: string]: string | DeepStringRecord };

// Cache: always has English as fallback, lazy-loads others
const translationCache: Partial<Record<Language, DeepStringRecord>> = { en };

const LANG_LOADERS: Record<
  Exclude<Language, "en">,
  () => Promise<DeepStringRecord>
> = {
  hi: () => import("@/i18n/hi.json").then((m) => m.default as DeepStringRecord),
  ta: () => import("@/i18n/ta.json").then((m) => m.default as DeepStringRecord),
  es: () => import("@/i18n/es.json").then((m) => m.default as DeepStringRecord),
  fr: () => import("@/i18n/fr.json").then((m) => m.default as DeepStringRecord),
};

function getNestedValue(obj: DeepStringRecord, path: string): string {
  const keys = path.split(".");
  let current: string | DeepStringRecord = obj;
  for (const key of keys) {
    if (typeof current !== "object" || current === null) return path;
    current = (current as DeepStringRecord)[key];
    if (current === undefined) return path;
  }
  return typeof current === "string" ? current : path;
}

export function useTranslation() {
  const language = useAppStore((s) => s.language);
  const rerender = useAppStore((s) => s.setLanguage); // stable ref used only for forceUpdate
  const loadedRef = useRef<Set<Language>>(new Set(["en"]));

  useEffect(() => {
    if (language === "en" || translationCache[language]) return;
    if (loadedRef.current.has(language)) return;
    const loader = LANG_LOADERS[language as Exclude<Language, "en">];
    if (!loader) return;
    loadedRef.current.add(language);
    loader().then((dict) => {
      translationCache[language] = dict;
      // Trigger re-render by calling setLanguage with same value
      rerender(language);
    });
  }, [language, rerender]);

  const dict = translationCache[language] ?? (en as DeepStringRecord);

  function t(key: string): string {
    return (
      getNestedValue(dict, key) ||
      getNestedValue(en as DeepStringRecord, key) ||
      key
    );
  }

  return { t, language };
}
