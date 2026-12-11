// Biography ("About Artist") content: editable from the admin panel, stored in
// Oracle as biography/data.json (see server/routes/biography.js, which mirrors
// these field names). Until the first save, the page shows the original
// translations and bundled photos. The editor saves every text field, so after
// that first save the stored text is the source of truth and the artistTitle*/
// artistText* translation keys only serve as a fallback if storage is empty.
import i18next from "../services/i18next";
import BioImage1 from "../components/assets/dusandjukaricBio1.png";
import BioImage2 from "../components/assets/dusandjukaricBio2.jpeg";

export const BIO_LANGS = ["en", "sr"];

// Text fields per language, with the translation keys that seed their defaults.
// Paragraphs are separated by a blank line.
export const BIO_TEXT_FIELDS = [
  { key: "title", label: "Title", defaultKeys: ["artistTitle1"] },
  { key: "subtitle", label: "Subtitle", defaultKeys: ["artistTitle2"] },
  {
    key: "section1",
    label: "Text next to photo 1",
    multiline: true,
    defaultKeys: ["artistText1", "artistText2", "artistText3"],
  },
  {
    key: "section2",
    label: "Text next to photo 2",
    multiline: true,
    defaultKeys: ["artistText4", "artistText5", "artistText6", "artistText7"],
  },
];

export const BIO_IMAGES = [
  { key: "image1", label: "Photo 1", fallback: BioImage1 },
  { key: "image2", label: "Photo 2", fallback: BioImage2 },
];

const resolveText = (lang, stored = {}) => {
  const t = i18next.getFixedT(lang);
  return Object.fromEntries(
    BIO_TEXT_FIELDS.map(({ key, defaultKeys }) => [
      key,
      // `??` so an intentionally cleared field stays empty
      stored[key] ?? defaultKeys.map((k) => t(k)).join("\n\n"),
    ])
  );
};

// Full biography with every field filled: stored value or original default.
export const resolveBiography = (stored = {}) => ({
  ...Object.fromEntries(BIO_LANGS.map((lang) => [lang, resolveText(lang, stored[lang])])),
  ...Object.fromEntries(BIO_IMAGES.map(({ key, fallback }) => [key, stored[key] || fallback])),
});
