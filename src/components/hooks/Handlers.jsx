import { useEffect } from "react";

// Older smart-TV browsers send "Left"/"Right"/"Esc" or only a keyCode for the
// remote's arrow and Back buttons, so match those too.
const LEFT = ["ArrowLeft", "Left", 37];
const RIGHT = ["ArrowRight", "Right", 39];
const CLOSE = ["Escape", "Esc", 27, 10009 /* Samsung Back */, 461 /* LG Back */];

function Handlers({ handleClosePopup, prevImage, nextImage }) {
  useEffect(() => {
    const handleKeyDown = (event) => {
      const is = (keys) => keys.includes(event.key) || keys.includes(event.keyCode);
      const action = is(CLOSE) ? handleClosePopup : is(LEFT) ? prevImage : is(RIGHT) ? nextImage : null;
      if (!action) return;
      // Stop the TV browser from also moving focus or scrolling the page.
      event.preventDefault();
      action();
    };

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [handleClosePopup, prevImage, nextImage]);

  return null;
}

export default Handlers;
