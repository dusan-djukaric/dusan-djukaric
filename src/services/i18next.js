import i18next from "i18next";
import { initReactI18next } from "react-i18next";
import en from "../locales/en/en.json";
import sr from "../locales/sr/sr.json";

export const languageResources = {
  en: { translation: en },
  sr: { translation: sr },
};

// localStorage can throw when the browser blocks site storage; don't let that break startup
const savedLanguage = () => {
  try {
    return localStorage.getItem("selectedLanguage");
  } catch {
    return null;
  }
};

i18next.use(initReactI18next).init({
  compatibilityJSON: "v3",
  // The nav stores the chosen language; start in it so every page renders correctly
  lng: savedLanguage() || "en",
  fallbackLng: "en",
  resources: languageResources,
});

// The nav selects "sr"; "rs" is also accepted, matching the earlier inline checks in Press/Exhibitions
export const isSerbian = (language) => language === "sr" || language === "rs";

export default i18next;
