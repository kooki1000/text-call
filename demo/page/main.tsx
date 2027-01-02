import { Theme } from "@astryxdesign/core/theme";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "@astryxdesign/core/reset.css";
import "@astryxdesign/core/astryx.css";
import "@fontsource-variable/inter";
import "../../app/src/global.css";
import { ringtypeTheme } from "../../app/src/theme";
import { Demo } from "./Demo";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <Theme theme={ringtypeTheme}>
      <Demo />
    </Theme>
  </StrictMode>,
);
