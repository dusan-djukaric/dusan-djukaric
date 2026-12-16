// Loading of the home page settings chosen in the admin "Home Page" tab
// (main image and text), with a per-tab cache so return visits show them at once.
import { useEffect, useState } from "react";

export const HOME_HERO_CACHE = "homeHero";
export const HOME_TEXT_CACHE = "homeText";

// Called by apiClient after the admin saves a setting, so the home page doesn't
// first show the previous value from the cache.
export const forgetHomeSetting = (cacheKey) => {
  try {
    sessionStorage.removeItem(cacheKey);
  } catch {} // storage blocked; nothing cached then
};

// Returns the setting, or undefined until known. The last value this tab loaded
// is shown at once while it's re-checked. `fallback` (the bundled default) is
// used if loading fails, or after `fallbackAfterMs` if the server is slow (the
// loaded value still replaces it when it arrives).
export function useHomeSetting(cacheKey, load, fallback, fallbackAfterMs) {
  const [value, setValue] = useState(() => {
    try {
      const cached = sessionStorage.getItem(cacheKey);
      return cached === null ? undefined : JSON.parse(cached);
    } catch {
      return undefined;
    }
  });

  useEffect(() => {
    let active = true;
    const showFallback = () =>
      active && setValue((current) => (current === undefined ? fallback : current));
    const timer = fallbackAfterMs !== undefined && setTimeout(showFallback, fallbackAfterMs);

    load()
      .then((loaded) => {
        try {
          sessionStorage.setItem(cacheKey, JSON.stringify(loaded));
        } catch {} // storage full or blocked; the cache is optional
        if (active) setValue(loaded);
      })
      .catch((err) => {
        console.error(`Failed to load the home page setting "${cacheKey}":`, err);
        showFallback(); // keeps a cached value if there is one
      })
      .finally(() => clearTimeout(timer));
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps -- load once per visit

  return value;
}
