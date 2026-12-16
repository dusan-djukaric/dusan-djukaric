// Editable text of the home page, stored in Oracle as home/text.json (see
// server/routes/home.js, which mirrors these field names). Each field name is
// also the translation key that supplies its original text, which is shown
// until the admin saves the text.
import i18next from "../services/i18next";

export const HOME_TEXT_LANGS = ["en", "sr"];
export const HOME_TEXT_MAX_LENGTH = 500; // per field

export const HOME_TEXT_FIELDS = [
  { key: "welcome", label: "Welcome line" },
  { key: "welcome_name", label: "Name (large text)" },
  { key: "about1", label: "Description, first line" },
  { key: "about2", label: "Description, second line" },
  { key: "slider", label: "Slider title (\"Impression of watercolor\")" },
];

// Every field for one language: stored value or the original translation.
// `??` so an intentionally cleared field stays empty.
export const resolveHomeText = (stored, lang) => {
  const t = i18next.getFixedT(lang);
  return Object.fromEntries(
    HOME_TEXT_FIELDS.map(({ key }) => [key, stored?.[lang]?.[key] ?? t(key)])
  );
};
