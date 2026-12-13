import React, { useEffect, useMemo, useRef, useState } from "react";
import apiClient from "../../services/apiClient";
import { getFileId, safeDecode } from "../../utils/paintingUrls";
import { SLIDES_TO_SHOW } from "./sliderConfig";

const PAGE_SIZE = 100; // storage keys per request; about half are metadata sidecars

const buttonClass =
  "border border-gray-600 rounded-lg px-6 py-2 hover:shadow-md uppercase tracking-wide disabled:opacity-50";
const smallButtonClass =
  "w-7 h-7 rounded bg-white/90 text-gray-700 shadow hover:bg-white disabled:opacity-30";
const gridClass = "grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-4";

// Painting thumbnail with a corner badge; children are overlaid controls
function Thumb({ url, title, badge, badgeClass, children }) {
  return (
    <>
      <img
        src={url}
        alt={title}
        loading="lazy"
        className="w-full h-32 object-contain"
      />
      {badge && (
        <span
          className={`absolute top-1 ${badgeClass} text-xs bg-gray-700 text-white rounded px-1.5`}
        >
          {badge}
        </span>
      )}
      {children}
      <p className="text-xs text-gray-600 truncate px-1 py-1">{title}</p>
    </>
  );
}

// Admin editor for the home page "Impression of watercolor" slider
function EditHomeSlider() {
  const [selected, setSelected] = useState(null); // [{ id, url, title }] in display order
  const [customized, setCustomized] = useState(false);
  const [folder, setFolder] = useState("available");
  const [paintings, setPaintings] = useState([]);
  const [loadingPaintings, setLoadingPaintings] = useState(false);
  const [search, setSearch] = useState("");
  const folderCache = useRef({}); // folder → paintings, so switching back doesn't refetch
  const [status, setStatus] = useState(null); // { type: "success" | "error", message? }
  const statusTimer = useRef(null);
  useEffect(() => () => clearTimeout(statusTimer.current), []);
  const [isSaving, setIsSaving] = useState(false);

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
        setStatus({
          type: "error",
          message: "Could not load the current selection",
        });
      });
  }, []);

  // Load every painting in the folder, page by page, so search covers all of them
  useEffect(() => {
    if (folderCache.current[folder]) {
      setPaintings(folderCache.current[folder]);
      setLoadingPaintings(false);
      return;
    }
    let active = true;
    setPaintings([]);
    setLoadingPaintings(true);
    (async () => {
      try {
        let token = null;
        let all = [];
        do {
          const page = await apiClient.getImages(folder, token, PAGE_SIZE);
          if (!active) return;
          all = [...all, ...page.images];
          setPaintings(all);
          token = page.hasMore ? page.continuationToken : null;
        } while (token);
        folderCache.current[folder] = all;
      } catch (err) {
        console.error(err);
      } finally {
        if (active) setLoadingPaintings(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [folder]);

  const selectedIds = useMemo(
    () => new Set((selected || []).map((s) => s.id)),
    [selected],
  );

  const visiblePaintings = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return paintings;
    return paintings.filter(({ metadata }) =>
      [metadata.title, safeDecode(metadata.titlesrb || "")].some((t) =>
        t?.toLowerCase().includes(term),
      ),
    );
  }, [paintings, search]);

  const remove = (id) => setSelected((prev) => prev.filter((s) => s.id !== id));

  const toggle = (id, img) =>
    selectedIds.has(id)
      ? remove(id)
      : setSelected((prev) => [
          ...prev,
          { id, url: img.url, title: img.metadata.title },
        ]);

  const move = (index, delta) =>
    setSelected((prev) => {
      const next = [...prev];
      [next[index], next[index + delta]] = [next[index + delta], next[index]];
      return next;
    });

  const save = async (ids) => {
    setIsSaving(true);
    try {
      // The list is kept after a restore, so it can be saved again
      const { customized } = await apiClient.updateHomeSlider(ids);
      setCustomized(customized);
      setStatus({ type: "success" });
    } catch (err) {
      console.error(err);
      setStatus({ type: "error", message: err.message });
    } finally {
      setIsSaving(false);
      // Restart the timer so an earlier save can't hide this save's message
      clearTimeout(statusTimer.current);
      statusTimer.current = setTimeout(() => setStatus(null), 3000);
    }
  };

  if (!selected)
    return <div className="py-20 text-center text-gray-400">Loading...</div>;

  return (
    <div className="max-w-6xl mx-auto px-6 pb-16">
      <h2 className="text-2xl text-gray-700 mb-2">Impression of watercolor</h2>
      <p className="text-sm text-gray-500 mb-6">
        Choose the paintings shown in the home page slider and set their order.
        {!customized &&
          " The slider currently shows the original default images."}
      </p>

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
              <Thumb
                url={slide.url}
                title={slide.title}
                badge={i + 1}
                badgeClass="left-1"
              >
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
          The slider shows {SLIDES_TO_SHOW} paintings at a time, so choose at
          least {SLIDES_TO_SHOW}.
        </p>
      )}

      <div className="flex flex-wrap items-center justify-end gap-4 mb-12">
        {status?.type === "success" && (
          <span className="text-green-600 text-sm">Saved.</span>
        )}
        {status?.type === "error" && (
          <span className="text-red-500 text-sm">
            Saving failed{status.message ? `: ${status.message}` : ""}. Please
            try again.
          </span>
        )}
        {customized && (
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

      {/* Painting picker */}
      <h3 className="text-lg font-medium text-gray-700 border-b pb-2 mb-4">
        All paintings
      </h3>
      <div className="flex flex-wrap gap-4 mb-6">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by title"
          aria-label="Search paintings"
          className="border border-gray-300 rounded px-3 py-2 text-sm w-64 focus:outline-none focus:border-gray-500"
        />
        <select
          value={folder}
          onChange={(e) => setFolder(e.target.value)}
          aria-label="Painting folder"
          className="border border-gray-300 rounded px-3 py-2 text-sm text-gray-600 bg-white focus:outline-none"
        >
          <option value="available">Available</option>
          <option value="sold">Sold</option>
        </select>
        {loadingPaintings && (
          <span className="text-sm text-gray-400 self-center">
            Loading paintings...
          </span>
        )}
      </div>
      <div className={gridClass}>
        {visiblePaintings.map((img) => {
          const id = getFileId(img.url);
          const isSelected = selectedIds.has(id);
          return (
            <button
              key={img.url}
              onClick={() => toggle(id, img)}
              aria-pressed={isSelected}
              className={`relative bg-gray-100 rounded text-left border-2 ${
                isSelected
                  ? "border-gray-700"
                  : "border-transparent hover:border-gray-300"
              }`}
            >
              <Thumb
                url={img.url}
                title={img.metadata.title}
                badge={isSelected && "✓"}
                badgeClass="right-1"
              />
            </button>
          );
        })}
      </div>
      {!loadingPaintings && visiblePaintings.length === 0 && (
        <p className="text-sm text-gray-400">No paintings found.</p>
      )}
    </div>
  );
}

export default EditHomeSlider;
