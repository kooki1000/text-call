import { defineTheme } from "@astryxdesign/core/theme";

// The colors, type and sizes in docs/ui.md, as Astryx tokens. Pairs are [light, dark].
const font = { family: "Inter Variable", fallbacks: "Inter, -apple-system, system-ui, sans-serif" };

export const ringtypeTheme = defineTheme({
  name: "ringtype",
  typography: { scale: { base: 17, ratio: 1.2 }, body: font, heading: font },
  tokens: {
    "--color-accent": "#1B5FD9",
    "--color-on-accent": "#FFFFFF",
    "--color-background-body": ["#FFFFFF", "#0E1116"],
    "--color-background-surface": ["#FFFFFF", "#0E1116"],
    "--color-background-muted": ["#F1F2F5", "#1A2029"],
    "--color-text-primary": ["#101319", "#F2F4F7"],
    "--color-text-secondary": ["#5C6370", "#9AA4B2"],
    "--color-text-accent": ["#174FB5", "#A9C6FF"],
    "--color-border": ["#E3E5E9", "#29313C"],
    "--color-error": "#D13438",
    "--color-on-error": "#FFFFFF",
    "--color-success": "#188A4B",
    "--color-on-success": "#FFFFFF",
    "--focus-outline-color": ["#1B5FD9", "#A9C6FF"],
    // A press takes 120ms. See the button rules below.
    "--duration-fast": "120ms",
    "--radius-element": "14px",
    "--size-element-lg": "52px",
    "--text-body-leading": "1.35",
    "--text-supporting-size": "13px",
    "--text-heading-1-size": "40px",
    "--text-heading-1-leading": "1.1",
    "--text-heading-2-size": "28px",
    "--text-heading-2-leading": "1.2",
  },
  components: {
    // A press scales to 0.97 and dims to 0.88. Astryx already scales by 0.98 and
    // stops for reduced motion, so only the amount is changed.
    button: {
      base: {
        "--_astryx-press-scale": "0.97",
        ":active": { opacity: "0.88" },
      },
    },
    // Our own fields set these for a small label that lines up with the text under it.
    // The label token itself also sizes buttons, such as Show in a field.
    "field-label": {
      base: {
        paddingInlineStart: "var(--label-indent, 0px)",
        fontSize: "var(--label-size, var(--text-label-size))",
        lineHeight: "var(--label-leading, var(--text-label-leading))",
      },
    },
    // A switch that is off is a grey that still shows on white, and its knob is white in both themes.
    switch: {
      base: {
        ":not([data-checked])": { backgroundColor: "light-dark(#8a919d, #5c6675)" },
      },
    },
    "switch-thumb": { base: { backgroundColor: "#FFFFFF" } },
    // Grey behind a friend's initial, not a color of its own. A screen can set the variables to change it.
    "avatar-fallback": {
      base: {
        backgroundColor: "var(--avatar-fill, light-dark(#5c6370, #343d4a))",
        color: "var(--avatar-letter, light-dark(#ffffff, #f2f4f7))",
        fontWeight: "500",
      },
    },
  },
});
