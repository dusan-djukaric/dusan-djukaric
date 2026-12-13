// Single source for public painting URLs on the frontend.
// Mirrored server-side in api/prerender.js and server/api/working.js (separate deployments).

export const SITE_URL = "https://www.dusandjukaric.com";

export const generateSlug = (title) =>
  (title || "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

// Full unique file ID from an Oracle URL (filename without final extension)
// e.g. ".../available/8307125870236.506.jpeg" → "8307125870236.506"
export const getFileId = (url) => url.split("/").pop().replace(/\.[^.]+$/, "");

// "slug-FILEID", e.g. "venice-8307125870236.506"
export const getPaintingUrlId = (url, metadata) => {
  const fileId = getFileId(url);
  const baseSlug = metadata.slug || generateSlug(metadata.title);
  return baseSlug ? `${baseSlug}-${fileId}` : fileId;
};

export const getPaintingPageUrl = (url, metadata) =>
  `${SITE_URL}/gallery/${getPaintingUrlId(url, metadata)}`;

// Serbian titles/descriptions are URI-encoded in painting metadata
export const safeDecode = (s) => { try { return decodeURIComponent(s); } catch { return s; } };
