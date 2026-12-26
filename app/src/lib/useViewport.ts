import { useEffect } from "react";

/**
 * Publishes the area above the on-screen keyboard as CSS variables. iOS Safari
 * lays the keyboard over the page, so the page can't work this out from CSS.
 */
export function useViewport() {
  useEffect(() => {
    const viewport = window.visualViewport;
    if (!viewport) return;
    const style = document.documentElement.style;
    const update = () => {
      // Pinch zoom also shrinks the visual viewport, and shouldn't move things.
      if (viewport.scale > 1.01) return;
      style.setProperty("--viewport-height", `${viewport.height}px`);
      style.setProperty("--viewport-top", `${viewport.offsetTop}px`);
    };
    update();
    viewport.addEventListener("resize", update);
    viewport.addEventListener("scroll", update);
    return () => {
      viewport.removeEventListener("resize", update);
      viewport.removeEventListener("scroll", update);
    };
  }, []);
}
