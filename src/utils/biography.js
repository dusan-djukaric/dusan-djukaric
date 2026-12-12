// Editable sections of the Biography page ("About Artist", "About Watercolor").
// Each is stored in Oracle as biography/<section>.json (see
// server/routes/biography.js, which mirrors these section and field names).
// Until a section's first save, the page shows the original translations and
// bundled photos. The editor saves every text field, so after that first save
// the stored text is the source of truth and the translation keys below only
// serve as a fallback if storage is empty.
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import i18next, { isSerbian } from "../services/i18next";
import apiClient from "../services/apiClient";
import BioImage1 from "../components/assets/dusandjukaricBio1.png";
import BioImage2 from "../components/assets/dusandjukaricBio2.jpeg";
import WatercolorImage1 from "../components/assets/aboutArt3.jpeg";
import WatercolorImage2 from "../components/assets/aboutArt4.jpeg";

export const BIO_LANGS = ["en", "sr"];

// Every section has the same fields; only the defaults differ.
// Paragraphs are separated by a blank line.
export const BIO_TEXT_FIELDS = [
  { key: "title", label: "Title" },
  { key: "subtitle", label: "Subtitle" },
  { key: "section1", label: "Text next to photo 1", multiline: true },
  { key: "section2", label: "Text next to photo 2", multiline: true },
];

export const BIO_IMAGES = [
  { key: "image1", label: "Photo 1" },
  { key: "image2", label: "Photo 2" },
];

// Per section: translation keys that seed each text field, and bundled photos.
export const BIO_SECTIONS = {
  artist: {
    label: "About Artist",
    defaultKeys: {
      title: ["artistTitle1"],
      subtitle: ["artistTitle2"],
      section1: ["artistText1", "artistText2", "artistText3"],
      section2: ["artistText4", "artistText5", "artistText6", "artistText7"],
    },
    images: { image1: BioImage1, image2: BioImage2 },
  },
  watercolor: {
    label: "About Watercolor",
    defaultKeys: {
      title: ["watercolorTitle1"],
      subtitle: ["watercolorTitle2"],
      section1: ["watercolorText1", "watercolorText2", "watercolorText3"],
      section2: ["watercolorText4", "watercolorText5", "watercolorText6", "watercolorText7"],
    },
    images: { image1: WatercolorImage1, image2: WatercolorImage2 },
  },
};

const resolveText = (section, lang, stored = {}) => {
  const t = i18next.getFixedT(lang);
  const { defaultKeys } = BIO_SECTIONS[section];
  return Object.fromEntries(
    BIO_TEXT_FIELDS.map(({ key }) => [
      key,
      // `??` so an intentionally cleared field stays empty
      stored[key] ?? defaultKeys[key].map((k) => t(k)).join("\n\n"),
    ])
  );
};

// Full section content with every field filled: stored value or original default.
export const resolveBiography = (section, stored = {}) => ({
  ...Object.fromEntries(BIO_LANGS.map((lang) => [lang, resolveText(section, lang, stored[lang])])),
  ...Object.fromEntries(
    BIO_IMAGES.map(({ key }) => [key, stored[key] || BIO_SECTIONS[section].images[key]])
  ),
});

// Loads a section as [bio, setBio]; bio is null until the request settles
// (falls back to defaults on error). setBio lets the admin editor work on it.
export function useBiography(section) {
  const [bio, setBio] = useState(null);
  useEffect(() => {
    let active = true; // ignore a late response after unmount or a section change
    apiClient
      .getBiography(section)
      .then((data) => active && setBio(resolveBiography(section, data || {})))
      .catch((err) => {
        console.error(`Failed to load biography section "${section}":`, err);
        if (active) setBio(resolveBiography(section));
      });
    return () => {
      active = false;
    };
  }, [section]);
  return [bio, setBio];
}

// For the public page: [bio, text], where text is the current language's fields.
export function useBiographyText(section) {
  const [bio] = useBiography(section);
  const { i18n } = useTranslation();
  return [bio, bio && (isSerbian(i18n.language) ? bio.sr : bio.en)];
}
