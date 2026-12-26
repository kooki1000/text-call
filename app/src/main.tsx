import { Theme } from "@astryxdesign/core/theme";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";
import "@astryxdesign/core/reset.css";
import "@astryxdesign/core/astryx.css";
import "@fontsource-variable/inter";
import "./global.css";
import { unlockSound } from "./sound";
import { ringtypeTheme } from "./theme";

unlockSound();

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <Theme theme={ringtypeTheme}>
      <App />
    </Theme>
  </StrictMode>,
);
