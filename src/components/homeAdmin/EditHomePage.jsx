import React, { useRef } from "react";
import EditHomeHero from "./EditHomeHero";
import EditHomeText from "./EditHomeText";
import EditHomeSlider from "./EditHomeSlider";

// Admin "Home Page" tab: the main image, the page text and the "Impression of watercolor" slider
function EditHomePage() {
  // Paintings loaded by either picker, shared by both and dropped when the tab closes
  const folderCache = useRef({});
  return (
    <>
      <EditHomeHero folderCache={folderCache} />
      <div className="border-t border-gray-200 pt-12">
        <EditHomeText />
      </div>
      <div className="border-t border-gray-200 pt-12">
        <EditHomeSlider folderCache={folderCache} />
      </div>
    </>
  );
}

export default EditHomePage;
