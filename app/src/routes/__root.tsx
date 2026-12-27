import { LinkProvider } from "@astryxdesign/core/Link";
import { Theme, generateThemeCSS } from "@astryxdesign/core/theme";
import inter from "@fontsource-variable/inter/files/inter-latin-wght-normal.woff2?url";
import { HeadContent, Outlet, Scripts, createRootRoute } from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";
import "@astryxdesign/core/reset.css";
import "@astryxdesign/core/astryx.css";
import "@fontsource-variable/inter";
import "../global.css";
import { APP_NAME } from "../../../shared/app";
import { ringtypeTheme } from "../theme";
import { AppLink } from "../ui/AppLink";

// The theme adds its CSS once React is running, so a page written out at build
// time would first show in Astryx's own colors. This puts the same rules in the HTML.
const { prose, component } = generateThemeCSS(ringtypeTheme);
const themeCss = `@layer reset, astryx-base, astryx-theme;@layer reset{${prose}}@layer astryx-theme{${component}}`;

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      {
        name: "viewport",
        content: "width=device-width, initial-scale=1, viewport-fit=cover, interactive-widget=resizes-content",
      },
      { name: "description", content: "A phone call, made of typing." },
      { title: APP_NAME },
    ],
    links: [
      { rel: "icon", href: "/icon.svg", type: "image/svg+xml" },
      { rel: "apple-touch-icon", href: "/apple-touch-icon.png" },
      { rel: "manifest", href: "/manifest.webmanifest" },
      { rel: "preload", href: inter, as: "font", type: "font/woff2", crossOrigin: "anonymous" },
    ],
  }),
  shellComponent: Document,
  component: Root,
});

function Document({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <HeadContent />
        {/* Here, since the router would keep only one of two tags with the same name. */}
        <meta name="theme-color" content="#FFFFFF" media="(prefers-color-scheme: light)" />
        <meta name="theme-color" content="#0E1116" media="(prefers-color-scheme: dark)" />
        <style dangerouslySetInnerHTML={{ __html: themeCss }} />
        {/* The build puts StyleX's rules in the CSS file. The dev server serves them here. */}
        {import.meta.env.DEV && <link rel="stylesheet" href="/virtual:stylex.css" />}
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function Root() {
  useEffect(() => {
    // Reloads the StyleX rules in development.
    if (import.meta.env.DEV) void import("virtual:stylex:runtime");
    // The service worker is what lets a phone install the app. The build makes it,
    // and browsers only allow it over HTTPS.
    else void navigator.serviceWorker?.register("/sw.js").catch(() => {});
  }, []);

  return (
    <Theme theme={ringtypeTheme}>
      <LinkProvider component={AppLink}>
        <Outlet />
      </LinkProvider>
    </Theme>
  );
}
