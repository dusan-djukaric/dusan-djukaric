import React, { useEffect, useRef, useState } from "react";
import apiClient from "../../services/apiClient";
import { BIO_LANGS, BIO_TEXT_FIELDS, BIO_IMAGES, resolveBiography } from "../../utils/biography";
import { resizeImages } from "../../utils/resizeImage";

const LANG_LABELS = { en: "English", sr: "Srpski" };

const inputClass =
  "w-full border border-gray-300 rounded px-3 py-2 text-sm leading-6 focus:outline-none focus:border-gray-500";

function EditBiography() {
  const [bio, setBio] = useState(null); // resolved biography: { en, sr, image1, image2 }
  const [pending, setPending] = useState({}); // new photos: { image1: { file, url } }
  const [status, setStatus] = useState(null); // { type: "success" | "error", message? }
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    apiClient.getBiography()
      .then((data) => setBio(resolveBiography(data)))
      .catch((err) => {
        console.error("Failed to load biography:", err);
        setBio(resolveBiography());
      });
  }, []);

  // Release preview URLs (which pin the original files in memory) on unmount
  const pendingRef = useRef(pending);
  pendingRef.current = pending;
  useEffect(
    () => () => Object.values(pendingRef.current).forEach((p) => p && URL.revokeObjectURL(p.url)),
    []
  );

  const updateField = (lang, key, value) =>
    setBio((prev) => ({ ...prev, [lang]: { ...prev[lang], [key]: value } }));

  const handleImageChange = (key, file) => {
    if (pending[key]) URL.revokeObjectURL(pending[key].url);
    setPending((prev) => ({
      ...prev,
      [key]: file ? { file, url: URL.createObjectURL(file) } : undefined,
    }));
  };

  const handleSave = async () => {
    const formData = new FormData();
    BIO_LANGS.forEach((lang) =>
      BIO_TEXT_FIELDS.forEach(({ key }) => formData.append(`${lang}.${key}`, bio[lang][key]))
    );

    setIsSaving(true);
    try {
      // Resize photos so the request stays under Vercel's ~4.5 MB body limit
      const photos = Object.entries(pending).filter(([, p]) => p);
      const resized = await resizeImages(photos.map(([, p]) => p.file));
      photos.forEach(([key], i) => formData.append(key, resized[i]));

      const { biography } = await apiClient.updateBiography(formData);
      setBio(resolveBiography(biography));
      Object.values(pending).forEach((p) => p && URL.revokeObjectURL(p.url));
      setPending({});
      setStatus({ type: "success" });
    } catch (err) {
      console.error(err);
      setStatus({ type: "error", message: err.message });
    } finally {
      setIsSaving(false);
      setTimeout(() => setStatus(null), 3000);
    }
  };

  if (!bio) return <div className="py-20 text-center text-gray-400">Loading...</div>;

  return (
    <div className="max-w-6xl mx-auto px-6 pb-16">
      <p className="text-sm text-gray-500 mb-6">
        Edit the "About Artist" section of the Biography page. Separate paragraphs with an
        empty line.
      </p>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {BIO_LANGS.map((lang) => (
          <div key={lang} className="flex flex-col gap-4">
            <h3 className="text-lg font-medium text-gray-700 border-b pb-2">
              {LANG_LABELS[lang]}
            </h3>
            {BIO_TEXT_FIELDS.map(({ key, label, multiline }) => {
              const Field = multiline ? "textarea" : "input";
              return (
                <label key={key} className="flex flex-col gap-1 text-sm text-gray-600">
                  {label}
                  <Field
                    {...(multiline ? { rows: 14 } : { type: "text" })}
                    className={inputClass}
                    value={bio[lang][key]}
                    onChange={(e) => updateField(lang, key, e.target.value)}
                  />
                </label>
              );
            })}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-8 mt-10">
        {BIO_IMAGES.map(({ key, label }) => (
          <div key={key} className="flex flex-col gap-2 text-sm text-gray-600">
            {label}
            <img
              src={pending[key]?.url || bio[key]}
              alt={label}
              className="w-full max-h-80 object-contain bg-gray-100 rounded"
            />
            <input
              key={bio[key]} // resets the picker once a new photo is saved
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(e) => handleImageChange(key, e.target.files[0])}
            />
          </div>
        ))}
      </div>

      <div className="flex items-center justify-end gap-4 mt-10">
        {status?.type === "success" && (
          <span className="text-green-600 text-sm">Biography saved.</span>
        )}
        {status?.type === "error" && (
          <span className="text-red-500 text-sm">
            Saving failed{status.message ? `: ${status.message}` : ""}. Please try again.
          </span>
        )}
        <button
          onClick={handleSave}
          disabled={isSaving}
          className="border border-gray-600 rounded-lg px-6 py-2 hover:shadow-md uppercase tracking-wide disabled:opacity-50"
        >
          {isSaving ? "Saving..." : "Save Biography"}
        </button>
      </div>
    </div>
  );
}

export default EditBiography;
