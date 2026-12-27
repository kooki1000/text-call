import { extname, join, normalize, sep } from "node:path";

// Text shrinks to about a quarter. Images and fonts are compressed already.
const TEXT = new Set([".css", ".html", ".js", ".json", ".svg", ".webmanifest"]);

/** Serves the built site. A path that isn't a file gets the empty shell, so call links open the app. */
export function staticFiles(root: string) {
  // Each file is compressed once, and again if a rebuild changes it.
  const compressed = new Map<string, { changed: number; bytes: Uint8Array<ArrayBuffer> }>();

  async function send(request: Request, path: string, cache: string) {
    const file = Bun.file(path);
    const headers = new Headers({ "Cache-Control": cache });
    if (!TEXT.has(extname(path))) return new Response(file, { headers });
    headers.set("Vary", "Accept-Encoding");
    if (!request.headers.get("Accept-Encoding")?.includes("gzip")) return new Response(file, { headers });

    let kept = compressed.get(path);
    if (kept?.changed !== file.lastModified) {
      kept = { changed: file.lastModified, bytes: Bun.gzipSync(await file.bytes()) };
      compressed.set(path, kept);
    }
    headers.set("Content-Encoding", "gzip");
    headers.set("Content-Type", file.type);
    return new Response(kept.bytes, { headers });
  }

  return async (request: Request): Promise<Response> => {
    if (request.method !== "GET" && request.method !== "HEAD") return new Response(null, { status: 405 });

    let path: string;
    try {
      path = decodeURIComponent(new URL(request.url).pathname);
    } catch {
      return new Response("Bad request", { status: 400 });
    }

    // A null byte or an overlong name makes the file system throw.
    if (path.includes("\0") || path.length > 200) return new Response("Bad request", { status: 400 });

    const wanted = normalize(join(root, path));
    if (wanted.startsWith(root + sep)) {
      if (
        await Bun.file(wanted)
          .exists()
          .catch(() => false)
      ) {
        // Vite puts a hash in the names under assets/, so those never change.
        const cache = path.startsWith("/assets/") ? "public, max-age=31536000, immutable" : "no-cache";
        return send(request, wanted, cache);
      }
      if (extname(path)) return new Response("Not found", { status: 404 });
    }

    // The main page was written out at build time. Every other page is drawn in the
    // browser, from the same empty shell.
    const page = join(root, path === "/" ? "index.html" : "_shell.html");
    if (!(await Bun.file(page).exists())) {
      return new Response("The app isn't built yet. Run: bun run build", { status: 503 });
    }
    return send(request, page, "no-cache");
  };
}
