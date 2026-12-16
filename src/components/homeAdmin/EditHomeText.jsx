import React, { useEffect, useState } from "react";
import apiClient from "../../services/apiClient";
import {
  HOME_TEXT_FIELDS,
  HOME_TEXT_LANGS,
  HOME_TEXT_MAX_LENGTH,
  resolveHomeText,
} from "../../utils/homeText";
import { buttonClass, useSaveStatus, SaveStatus, LoadErrorNotice } from "./saveStatus";

const LANG_LABELS = { en: "English", sr: "Srpski" };

const inputClass =
  "w-full border border-gray-300 rounded px-3 py-2 text-sm leading-6 focus:outline-none focus:border-gray-500";

// Every field in both languages: saved text or the original translations
const resolveAll = (stored) =>
  Object.fromEntries(HOME_TEXT_LANGS.map((lang) => [lang, resolveHomeText(stored, lang)]));

// Admin editor for the text on the home page (welcome text and slider title)
function EditHomeText() {
  const [text, setText] = useState(null); // { en: {...}, sr: {...} }; null while loading
  const [customized, setCustomized] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [status, isSaving, runSave] = useSaveStatus();

  useEffect(() => {
    let active = true;
    apiClient
      .getHomeText()
      .then((data) => {
        if (!active) return;
        setText(resolveAll(data.text));
        setCustomized(data.customized);
      })
      .catch((err) => {
        console.error(err);
        if (!active) return;
        setText(resolveAll(null));
        setLoadError(true);
      });
    return () => {
      active = false;
    };
  }, []);

  const updateField = (lang, key, value) =>
    setText((prev) => ({ ...prev, [lang]: { ...prev[lang], [key]: value } }));

  const save = () =>
    runSave(async () => {
      await apiClient.updateHomeText(text);
      setCustomized(true);
    });

  const restore = () =>
    window.confirm("Show the original home page text in both languages instead of your changes?") &&
    runSave(async () => {
      await apiClient.updateHomeText(null);
      setText(resolveAll(null));
      setCustomized(false);
    });

  if (!text) return <div className="py-20 text-center text-gray-400">Loading...</div>;

  return (
    <div className="max-w-6xl mx-auto px-6 pb-16">
      <h2 className="text-2xl text-gray-700 mb-2">Home page text</h2>
      <p className="text-sm text-gray-500 mb-6">
        The text over the main image and the title above the slider. On larger screens the two
        description lines are shown on separate lines.
        {!customized && !loadError && " It currently shows the original text."}
      </p>
      {loadError && <LoadErrorNotice what="text" savingOff />}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {HOME_TEXT_LANGS.map((lang) => (
          <div key={lang} className="flex flex-col gap-4">
            <h3 className="text-lg font-medium text-gray-700 border-b pb-2">
              {LANG_LABELS[lang]}
            </h3>
            {HOME_TEXT_FIELDS.map(({ key, label }) => (
              <label key={key} className="flex flex-col gap-1 text-sm text-gray-600">
                {label}
                <input
                  type="text"
                  maxLength={HOME_TEXT_MAX_LENGTH}
                  className={inputClass}
                  value={text[lang][key]}
                  onChange={(e) => updateField(lang, key, e.target.value)}
                />
              </label>
            ))}
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-end gap-4 mt-8">
        <SaveStatus status={status} />
        {/* After a load error the current state is unknown, so restoring stays possible */}
        {(customized || loadError) && (
          <button onClick={restore} disabled={isSaving} className={buttonClass}>
            Restore original text
          </button>
        )}
        <button onClick={save} disabled={isSaving || loadError} className={buttonClass}>
          {isSaving ? "Saving..." : "Save text"}
        </button>
      </div>
    </div>
  );
}

export default EditHomeText;
