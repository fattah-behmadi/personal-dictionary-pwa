import i18next from "i18next";
import { initReactI18next } from "react-i18next";
import enAssistant from "./locales/en/assistant.json";
import enCommon from "./locales/en/common.json";
import enEditor from "./locales/en/editor.json";
import enDetail from "./locales/en/entry-detail.json";
import enErrors from "./locales/en/errors.json";
import enLibrary from "./locales/en/library.json";
import enReports from "./locales/en/reports.json";
import enSettings from "./locales/en/settings.json";
import enTrash from "./locales/en/trash.json";
import faAssistant from "./locales/fa/assistant.json";
import faCommon from "./locales/fa/common.json";
import faEditor from "./locales/fa/editor.json";
import faDetail from "./locales/fa/entry-detail.json";
import faErrors from "./locales/fa/errors.json";
import faLibrary from "./locales/fa/library.json";
import faReports from "./locales/fa/reports.json";
import faSettings from "./locales/fa/settings.json";
import faTrash from "./locales/fa/trash.json";

export const supportedLanguages = ["en", "fa"] as const;
export type Language = (typeof supportedLanguages)[number];
export const languageStorageKey = "lexicon.language";
export function resolveLanguage(value: string | null | undefined): Language {
  return value?.toLowerCase().split("-")[0] === "fa" ? "fa" : "en";
}
export function detectLanguage(): Language {
  try {
    const saved = localStorage.getItem(languageStorageKey);
    if (supportedLanguages.includes(saved as Language))
      return saved as Language;
  } catch {
    /* Language switching also works without storage access. */
  }
  return resolveLanguage(navigator.language);
}
export const resources = {
  en: {
    common: enCommon,
    library: enLibrary,
    editor: enEditor,
    "entry-detail": enDetail,
    assistant: enAssistant,
    reports: enReports,
    settings: enSettings,
    trash: enTrash,
    errors: enErrors,
  },
  fa: {
    common: faCommon,
    library: faLibrary,
    editor: faEditor,
    "entry-detail": faDetail,
    assistant: faAssistant,
    reports: faReports,
    settings: faSettings,
    trash: faTrash,
    errors: faErrors,
  },
};
export const i18n = i18next.createInstance();
function applyLanguage(language: string) {
  const resolved = resolveLanguage(language);
  document.documentElement.lang = resolved;
  document.documentElement.dir = resolved === "fa" ? "rtl" : "ltr";
  document.title = resolved === "fa" ? "واژه‌نامه شخصی" : "Personal Lexicon";
  try {
    localStorage.setItem(languageStorageKey, resolved);
  } catch {
    /* Keep the in-memory preference when storage is disabled. */
  }
}
i18n.on("languageChanged", applyLanguage);
void i18n
  .use(initReactI18next)
  .init({
    resources,
    lng: detectLanguage(),
    fallbackLng: "en",
    supportedLngs: [...supportedLanguages],
    defaultNS: "common",
    interpolation: { escapeValue: false },
    initAsync: false,
  });
export function changeLanguage(language: Language) {
  return i18n.changeLanguage(language);
}
export function formatDate(value: string, includeTime = false) {
  const locale = resolveLanguage(i18n.language) === "fa" ? "fa-IR" : "en-GB";
  const date = new Date(value);
  return includeTime
    ? date.toLocaleString(locale)
    : date.toLocaleDateString(locale);
}
