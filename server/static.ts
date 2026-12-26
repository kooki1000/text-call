import { extname, join, normalize, sep } from "node:path";

/** Serves the built app, falling back to index.html so call links open it. */
export function staticFiles(root: string) {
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
      const file = Bun.file(wanted);
      if (await file.exists().catch(() => false)) {
        // Vite puts a hash in the names under assets/, so those never change.
        const cache = path.startsWith("/assets/") ? "public, max-age=31536000, immutable" : "no-cache";
        return new Response(file, { headers: { "Cache-Control": cache } });
      }
      if (extname(path)) return new Response("Not found", { status: 404 });
    }

    const index = Bun.file(join(root, "index.html"));
    if (!(await index.exists())) return new Response("The app isn't built yet. Run: bun run build", { status: 503 });
    return new Response(index, { headers: { "Cache-Control": "no-cache" } });
  };
}
