// Painting picker shared by the admin "Home Page" editors (main image and slider)
import React, { useEffect, useMemo, useState } from "react";
import apiClient from "../../services/apiClient";
import { getFileId, safeDecode } from "../../utils/paintingUrls";

const PAGE_SIZE = 100; // storage keys per request; about half are metadata sidecars

// Caption for a painting in the editors: English title, else Serbian, else a placeholder.
// Takes picker metadata (titlesrb URI-encoded) or a server painting (already decoded).
export const displayTitle = ({ title, titlesrb }) =>
  title || safeDecode(titlesrb || "") || "Untitled painting";

export const gridClass = "grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-4";

// Painting thumbnail with a corner badge; children are overlaid controls
export function Thumb({ url, title, badge, badgeClass, children }) {
  return (
    <>
      <img src={url} alt={title} loading="lazy" className="w-full h-32 object-contain" />
      {badge && (
        <span className={`absolute top-1 ${badgeClass} text-xs bg-gray-700 text-white rounded px-1.5`}>
          {badge}
        </span>
      )}
      {children}
      <p className="text-xs text-gray-600 truncate px-1 py-1">{title}</p>
    </>
  );
}

// Searchable grid of every painting in a folder. `folderCache` (a ref owned by the
// tab) lets several pickers share loaded folders. onPick(id, { id, url, title }).
export function PaintingPicker({ folderCache, isSelected, onPick }) {
  const [folder, setFolder] = useState("available");
  const [paintings, setPaintings] = useState([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");

  // Load every painting in the folder, page by page, so search covers all of them
  useEffect(() => {
    if (folderCache.current[folder]) {
      setPaintings(folderCache.current[folder]);
      setLoading(false);
      return;
    }
    let active = true;
    setPaintings([]);
    setLoading(true);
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
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [folder, folderCache]);

  const visiblePaintings = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return paintings;
    return paintings.filter(({ metadata }) =>
      [metadata.title, safeDecode(metadata.titlesrb || "")].some((t) => t?.toLowerCase().includes(term))
    );
  }, [paintings, search]);

  return (
    <>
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
        {loading && <span className="text-sm text-gray-400 self-center">Loading paintings...</span>}
      </div>
      <div className={gridClass}>
        {visiblePaintings.map((img) => {
          const id = getFileId(img.url);
          const picked = isSelected(id);
          const title = displayTitle(img.metadata);
          return (
            <button
              key={img.url}
              onClick={() => onPick(id, { id, url: img.url, title })}
              aria-pressed={picked}
              className={`relative bg-gray-100 rounded text-left border-2 ${
                picked ? "border-gray-700" : "border-transparent hover:border-gray-300"
              }`}
            >
              <Thumb url={img.url} title={title} badge={picked && "✓"} badgeClass="right-1" />
            </button>
          );
        })}
      </div>
      {!loading && visiblePaintings.length === 0 && (
        <p className="text-sm text-gray-400">No paintings found.</p>
      )}
    </>
  );
}
