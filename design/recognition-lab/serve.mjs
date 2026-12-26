// Tiny static server for a design lab (node serve.mjs [port]). Zero dependencies, Node 18 or later.
// REQUIRED, not a convenience: the shell reaches into each variant's iframe (keys inside the design,
// pausing hidden variants), and browsers only allow that from one http origin. Opened
// as a file:// page, the shell shows a warning instead.
//
// Usage: node serve.mjs [port] [extra address...]
// It answers on this machine only (127.0.0.1). To open the lab on a phone over Tailscale, add the
// Tailscale address: `node serve.mjs 8744 $(tailscale ip -4)`. Never 0.0.0.0: that is the whole Wi-Fi.
// It serves this folder and nothing above it: copy any real images, fonts or video into the lab.
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL(".", import.meta.url));
const [portArg, ...extra] = process.argv.slice(2);
const port = Number(portArg || 8744);
const hosts = ["127.0.0.1", ...extra];
const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript",
  ".mjs": "text/javascript",
  ".css": "text/css",
  ".json": "application/json",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".gif": "image/gif",
  ".webp": "image/webp",
  ".avif": "image/avif",
  ".ico": "image/x-icon",
  ".mp4": "video/mp4",
  ".webm": "video/webm",
  ".woff2": "font/woff2",
  ".woff": "font/woff",
  ".ttf": "font/ttf",
  ".otf": "font/otf",
};

async function handle(req, res) {
  if (req.method !== "GET" && req.method !== "HEAD") {
    res.writeHead(405, { allow: "GET, HEAD" });
    return res.end();
  }
  try {
    const url = new URL(req.url ?? "/", "http://x");
    let path = normalize(decodeURIComponent(url.pathname)).replace(/^([/\\]|\.\.)+/, "");
    if (path.split(/[/\\]/).some((part) => part.startsWith("."))) throw new Error("hidden"); // .git, .env…
    if (path === "" || path.endsWith("/")) path += "index.html";
    const body = await readFile(join(root, path));
    res.writeHead(200, {
      "content-type": MIME[extname(path).toLowerCase()] ?? "application/octet-stream",
      "content-length": body.length,
      "cache-control": "no-store",
    });
    res.end(req.method === "HEAD" ? undefined : body); // the shell HEADs each variant to see if it exists
  } catch {
    res.writeHead(404, { "content-type": "text/plain" });
    res.end("not found");
  }
}
for (const host of hosts) {
  createServer(handle)
    .on("error", (e) => {
      if (host !== "127.0.0.1" && e.code === "EADDRNOTAVAIL") {
        // An extra address that isn't up (Tailscale off): keep serving this machine, say so.
        return console.warn(`${host} is not an address of this machine right now (is Tailscale up?): serving localhost only`);
      }
      console.error(e.code === "EADDRINUSE" ? `port ${port} is in use: pass another, e.g. node serve.mjs ${port + 1}` : e.message);
      process.exit(1);
    })
    .listen(port, host, () => console.log(`design lab → http://${host === "127.0.0.1" ? "localhost" : host}:${port}`));
}
