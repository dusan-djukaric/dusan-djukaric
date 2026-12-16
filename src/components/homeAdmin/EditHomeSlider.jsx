import React, { useEffect, useMemo, useState } from "react";
import apiClient from "../../services/apiClient";
import { SLIDES_TO_SHOW } from "../slider/sliderConfig";
import { gridClass, Thumb, PaintingPicker, displayTitle } from "./PaintingPicker";
import { buttonClass, useSaveStatus, SaveStatus } from "./saveStatus";

const smallButtonClass =
  "w-7 h-7 rounded bg-white/90 text-gray-700 shadow hover:bg-white disabled:opacity-30";

// Admin editor for the home page "Impression of watercolor" slider
function EditHomeSlider({ folderCache }) {
  const [selected, setSelected] = useState(null); // [{ id, url, title }] in display order
  const [customized, setCustomized] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [status, isSaving, runSave] = useSaveStatus();

  useEffect(() => {
    apiClient
      .getHomeSlider()
      .then((data) => {
        setSelected(data.paintings);
        setCustomized(data.customized);
      })
      .catch((err) => {
        console.error(err);
        setSelected([]);
        setLoadError(true);
      });
  }, []);

  const selectedIds = useMemo(() => new Set((selected || []).map((s) => s.id)), [selected]);

  const remove = (id) => setSelected((prev) => prev.filter((s) => s.id !== id));

  const toggle = (id, painting) =>
    selectedIds.has(id) ? remove(id) : setSelected((prev) => [...prev, painting]);

  const move = (index, delta) =>
    setSelected((prev) => {
      const next = [...prev];
      [next[index], next[index + delta]] = [next[index + delta], next[index]];
      return next;
    });

  // The list is kept after a restore, so it can be saved again
  const save = (ids) =>
    runSave(async () => setCustomized((await apiClient.updateHomeSlider(ids)).customized));

  if (!selected) return <div className="py-20 text-center text-gray-400">Loading...</div>;

  return (
    <div className="max-w-6xl mx-auto px-6 pb-16">
      <h2 className="text-2xl text-gray-700 mb-2">Impression of watercolor</h2>
      <p className="text-sm text-gray-500 mb-6">
        Choose the paintings shown in the home page slider and set their order.
        {!customized && !loadError && " The slider currently shows the original default images."}
      </p>
      {loadError && (
        <p className="text-sm text-red-500 mb-4">Could not load the current selection.</p>
      )}

      {/* Current selection */}
      <h3 className="text-lg font-medium text-gray-700 border-b pb-2 mb-4">
        Your selection ({selected.length})
      </h3>
      {selected.length === 0 ? (
        <p className="text-sm text-gray-400 mb-4">
          No paintings selected. Click paintings below to add them.
        </p>
      ) : (
        <div className={`${gridClass} mb-4`}>
          {selected.map((slide, i) => (
            <div key={slide.id} className="relative bg-gray-100 rounded">
              <Thumb url={slide.url} title={displayTitle(slide)} badge={i + 1} badgeClass="left-1">
                <div className="absolute bottom-1 inset-x-1 flex justify-between">
                  <button
                    className={smallButtonClass}
                    onClick={() => move(i, -1)}
                    disabled={i === 0}
                    aria-label="Move earlier"
                  >
                    ←
                  </button>
                  <button
                    className={smallButtonClass}
                    onClick={() => remove(slide.id)}
                    aria-label="Remove"
                  >
                    ✕
                  </button>
                  <button
                    className={smallButtonClass}
                    onClick={() => move(i, 1)}
                    disabled={i === selected.length - 1}
                    aria-label="Move later"
                  >
                    →
                  </button>
                </div>
              </Thumb>
            </div>
          ))}
        </div>
      )}
      {selected.length > 0 && selected.length < SLIDES_TO_SHOW && (
        <p className="text-sm text-amber-600 mb-4">
          The slider shows {SLIDES_TO_SHOW} paintings at a time, so choose at least {SLIDES_TO_SHOW}.
        </p>
      )}

      <div className="flex flex-wrap items-center justify-end gap-4 mb-12">
        <SaveStatus status={status} />
        {(customized || loadError) && (
          <button
            onClick={() =>
              window.confirm(
                "Show the original default images on the home page instead of your selection?"
              ) && save(null)
            }
            disabled={isSaving}
            className={buttonClass}
          >
            Restore default images
          </button>
        )}
        <button
          onClick={() => save(selected.map((s) => s.id))}
          disabled={isSaving || selected.length === 0}
          className={buttonClass}
        >
          {isSaving ? "Saving..." : "Save slider"}
        </button>
      </div>

      <h3 className="text-lg font-medium text-gray-700 border-b pb-2 mb-4">All paintings</h3>
      <PaintingPicker
        folderCache={folderCache}
        isSelected={(id) => selectedIds.has(id)}
        onPick={toggle}
      />
    </div>
  );
}

export default EditHomeSlider;
