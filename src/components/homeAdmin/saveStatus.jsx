// Save button styling and result message shared by the admin "Home Page" editors
import React, { useEffect, useRef, useState } from "react";

export const buttonClass =
  "border border-gray-600 rounded-lg px-6 py-2 hover:shadow-md uppercase tracking-wide disabled:opacity-50";

// Runs a save and shows its result for 3 seconds: [status, isSaving, runSave]
export function useSaveStatus() {
  const [status, setStatus] = useState(null); // { type: "success" | "error", message? }
  const [isSaving, setIsSaving] = useState(false);
  const timer = useRef(null);
  useEffect(() => () => clearTimeout(timer.current), []);

  const runSave = async (saveFn) => {
    setIsSaving(true);
    try {
      await saveFn();
      setStatus({ type: "success" });
    } catch (err) {
      console.error(err);
      setStatus({ type: "error", message: err.message });
    } finally {
      setIsSaving(false);
      // Restart the timer so an earlier save can't hide this save's message
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setStatus(null), 3000);
    }
  };
  return [status, isSaving, runSave];
}

export function SaveStatus({ status }) {
  if (status?.type === "success") return <span className="text-green-600 text-sm">Saved.</span>;
  if (status?.type === "error") {
    return (
      <span className="text-red-500 text-sm">
        Saving failed{status.message ? `: ${status.message}` : ""}. Please try again.
      </span>
    );
  }
  return null;
}
