import React, { useEffect, useRef, useState } from "react";
import apiClient from "../../services/apiClient";
import DefaultHero from "../assets/homeimage.jpeg";
import { PaintingPicker, displayTitle } from "./PaintingPicker";
import { buttonClass, useSaveStatus, SaveStatus, LoadErrorNotice } from "./saveStatus";

// Admin editor for the full-screen main image at the top of the home page
function EditHomeHero({ folderCache }) {
  const [saved, setSaved] = useState(undefined); // { id, url, title } | null (default); undefined while loading
  const [customized, setCustomized] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [pending, setPending] = useState(null); // picked but not saved yet
  const [picking, setPicking] = useState(false);
  const [status, isSaving, runSave] = useSaveStatus();
  const previewRef = useRef(null);

  useEffect(() => {
    apiClient
      .getHomeHero()
      .then((data) => {
        setSaved(data.painting);
        setCustomized(data.customized);
      })
      .catch((err) => {
        console.error(err);
        setSaved(null);
        setLoadError(true);
      });
  }, []);

  const shown = pending || saved;

  const save = () =>
    runSave(async () => {
      await apiClient.updateHomeHero(pending.id);
      setSaved(pending);
      setPending(null);
      setCustomized(true);
    });

  const restore = () =>
    window.confirm("Show the original default image at the top of the home page?") &&
    runSave(async () => {
      await apiClient.updateHomeHero(null);
      setSaved(null);
      setPending(null);
      setCustomized(false);
    });

  if (saved === undefined) return <div className="py-20 text-center text-gray-400">Loading...</div>;

  return (
    <div className="max-w-6xl mx-auto px-6 pb-16">
      <h2 className="text-2xl text-gray-700 mb-2">Main image</h2>
      <p className="text-sm text-gray-500 mb-6">
        The full-screen painting at the top of the home page. It is cropped to fill the screen, so
        wide (landscape) paintings work best.
        {!customized && !loadError && " It currently shows the original default image."}
        {customized && !saved && " The chosen painting was deleted, so the default image is shown."}
      </p>
      {/* Saving stays on: it only ever saves a newly chosen painting */}
      {loadError && <LoadErrorNotice what="main image" />}

      {/* Approximates the crop on a wide screen */}
      <div
        ref={previewRef}
        className="w-full aspect-video max-h-[28rem] overflow-hidden rounded bg-gray-100 mb-2"
      >
        <img
          src={shown?.url || DefaultHero}
          alt={shown ? displayTitle(shown) : "Default main image"}
          className="w-full h-full object-cover"
        />
      </div>
      <p className="text-xs text-gray-500 mb-6">
        {pending
          ? `New: ${pending.title} (not saved yet)`
          : saved
            ? displayTitle(saved)
            : "Default image"}
      </p>

      <div className="flex flex-wrap items-center justify-end gap-4 mb-8">
        <SaveStatus status={status} />
        {/* After a load error the current state is unknown, so restoring stays possible */}
        {(customized || loadError) && (
          <button onClick={restore} disabled={isSaving} className={buttonClass}>
            Restore default image
          </button>
        )}
        <button onClick={() => setPicking((p) => !p)} className={buttonClass}>
          {picking ? "Close paintings" : "Choose a painting"}
        </button>
        {pending && (
          <button onClick={() => setPending(null)} disabled={isSaving} className={buttonClass}>
            Cancel
          </button>
        )}
        <button onClick={save} disabled={isSaving || !pending} className={buttonClass}>
          {isSaving ? "Saving..." : "Save main image"}
        </button>
      </div>

      {picking && (
        <PaintingPicker
          folderCache={folderCache}
          isSelected={(id) => shown?.id === id}
          onPick={(id, painting) => {
            setPending(id === saved?.id ? null : painting);
            setPicking(false);
            previewRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
          }}
        />
      )}
    </div>
  );
}

export default EditHomeHero;
