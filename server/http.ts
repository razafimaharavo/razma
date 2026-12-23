import { createServer, IncomingMessage, ServerResponse } from "node:http";
import { readFileSync, createReadStream, statSync } from "node:fs";
import { extname, join } from "node:path";
import { languages, Lang, origin } from "../content";
import { limiter } from "./quota";
import { chat, validContext } from "./chat";
import { maxFileBytes } from "../content/attachment";
import { checkedAttachment } from "./attachment";
import { deliver, validate } from "./mail";
const mime: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css",
  ".js": "text/javascript",
  ".woff2": "font/woff2",
  ".webp": "image/webp",
  ".png": "image/png",
  ".xml": "application/xml",
  ".txt": "text/plain",
};
function json(res: ServerResponse, status: number, data: object = {}) {
  res.writeHead(status, { "Content-Type": "application/json" });
  res.end(JSON.stringify(data));
}
const maxJson = 16384;
async function body(req: IncomingMessage, limit: number) {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const c of req.iterator({ destroyOnReturn: false })) {
    size += c.length;
    if (size > limit) {
      req.resume();
      return;
    }
    chunks.push(c);
  }
  return Buffer.concat(chunks);
}
async function parseBody(
  bytes: Buffer,
  multipart: boolean,
  contentType: string,
) {
  if (!multipart)
    return { data: JSON.parse(bytes.toString()), file: undefined };
  const entries = await new Response(new Uint8Array(bytes), {
    headers: { "Content-Type": contentType },
  }).formData();
  const data: Record<string, string> = Object.create(null);
  let file: File | undefined;
  for (const [name, value] of entries) {
    if (name === "attachment") {
      if (file || typeof value === "string") return;
      file = value;
    } else {
      if (typeof value !== "string" || Object.hasOwn(data, name)) return;
      data[name] = value;
    }
  }
  if (!file || Buffer.byteLength(JSON.stringify(data)) > maxJson) return;
  return { data, file };
}
// An export can replace the HTML while this Node process keeps running.
export function watchManifest(path: string) {
  let previous = "";
  let manifest: { origin: string; hashes: Record<string, string> };
  return () => {
    const { ino, mtimeNs } = statSync(path, { bigint: true });
    const revision = ino + ":" + mtimeNs;
    if (revision !== previous) {
      const next = JSON.parse(readFileSync(path, "utf8"));
      if (
        process.env.NODE_ENV === "production" &&
        (!origin.startsWith("https://") || origin !== next.origin)
      )
        throw Error("SITE_URL must match the HTTPS build");
      manifest = next;
      previous = revision;
    }
    return manifest;
  };
}

function allowedOrigin(req: IncomingMessage) {
  const supplied = req.headers.origin;
  if (process.env.NODE_ENV === "development") {
    const host = req.headers.host;
    return (
      !!host &&
      /^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host) &&
      supplied === "http://" + host
    );
  }
  if (supplied === origin) return true;
  if (process.env.NODE_ENV === "production") return false;
  const local = new URL(origin);
  if (
    local.protocol !== "http:" ||
    !["localhost", "127.0.0.1"].includes(local.hostname)
  )
    return false;
  local.hostname = local.hostname === "localhost" ? "127.0.0.1" : "localhost";
  return supplied === local.origin && req.headers.host === local.host;
}

export function createApi(dir: string, mail = deliver) {
  const take = limiter(dir);
  return async (
    req: IncomingMessage,
    res: ServerResponse,
    path: "/api/chat" | "/api/contact",
  ) => {
    if (req.method !== "POST") return json(res, 405);
    if (!allowedOrigin(req)) return json(res, 403);
    const contentType = req.headers["content-type"] || "";
    const type = contentType.split(";")[0].trim().toLowerCase();
    const multipart = path === "/api/contact" && type === "multipart/form-data";
    if (!multipart && type !== "application/json") return json(res, 415);
    const ip = req.socket.remoteAddress || "shared";
    if (!take("all", 600, 60) || !take(ip + path, 30, 60))
      return json(res, 429);
    const limit = multipart ? maxFileBytes + maxJson + 8192 : maxJson;
    if (Number(req.headers["content-length"]) > limit) return json(res, 413);
    if (
      multipart &&
      (!take("upload:" + ip, 10, 900) || !take("uploads", 60, 900))
    )
      return json(res, 429);
    const bytes = await body(req, limit);
    if (!bytes) return json(res, 413);
    const parsed = await parseBody(bytes, multipart, contentType).catch(
      () => undefined,
    );
    if (!parsed) return json(res, multipart ? 422 : 400);
    const b = parsed.data;
    if (!b || !languages.includes(b.lang)) return json(res, 400);
    const lang = b.lang as Lang;
    if (path === "/api/chat") {
      if (
        typeof b.q !== "string" ||
        !b.q.trim() ||
        b.q.length > 500 ||
        !validContext(b.context === undefined ? [] : b.context) ||
        Object.keys(b).some((k) => !["q", "lang", "context"].includes(k))
      )
        return json(res, 400);
      if (!take("chat-burst:" + ip, 6, 10)) return json(res, 429);
      return json(
        res,
        200,
        await chat(b.q, lang, take, process.env, b.context),
      );
    }
    const lead = validate(b, lang);
    if (!lead) return json(res, 400);
    if (parsed.file) {
      const attachment = await checkedAttachment(parsed.file);
      if (!attachment) return json(res, 422);
      lead.attachment = attachment;
    }
    if (
      !take("contact:" + ip, 5, 900) ||
      !take("recipient:" + lead.email.toLowerCase(), 2, 3600) ||
      !take("mail", 40, 3600)
    )
      return json(res, 429);
    return json(res, 200, await mail(lead, lang));
  };
}
export function server(
  dir = process.env.RUNTIME_DIR || ".runtime",
  mail = deliver,
) {
  const api = createApi(dir, mail);
  const currentManifest = watchManifest("dist/manifest.json");
  currentManifest();
  return createServer(
    { requestTimeout: 15000, headersTimeout: 10000 },
    async (req, res) => {
      res.setHeader("Cache-Control", "no-store");
      res.setHeader("X-Content-Type-Options", "nosniff");
      res.setHeader("X-Frame-Options", "DENY");
      res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
      res.setHeader(
        "Permissions-Policy",
        "camera=(), microphone=(), geolocation=(), payment=()",
      );
      res.setHeader(
        "Content-Security-Policy",
        "default-src 'none'; frame-ancestors 'none'",
      );
      if (origin.startsWith("https://"))
        res.setHeader("Strict-Transport-Security", "max-age=31536000");
      try {
        const path = req
          .url!.split("?")[0]
          .replaceAll("%5B", "[")
          .replaceAll("%5D", "]");
        if (path === "/api/contact" || path === "/api/chat") {
          return await api(req, res, path);
        }
        if (!["HEAD", "GET"].includes(req.method!)) return json(res, 405);
        if (
          !/^\/[a-zA-Z0-9_./\[\]-]*$/.test(path) ||
          path.split("/").includes("..") ||
          path.includes("//")
        )
          return json(res, 404);
        const file = path.slice(1) + (path.endsWith("/") ? "index.html" : "");
        const type = mime[extname(file)];
        const hashes =
          !type || file.endsWith(".html") ? currentManifest().hashes : {};
        if (!type && Object.hasOwn(hashes, file + "/index.html")) {
          res.writeHead(308, { Location: path + "/" });
          res.end();
          return;
        }
        const full = join("out", file);
        if (
          !type ||
          !statSync(full, { throwIfNoEntry: false })?.isFile() ||
          (file.endsWith(".html") && !Object.hasOwn(hashes, file))
        )
          return json(res, 404);
        const dictation = file === "dictation.html";
        if (dictation) {
          res.setHeader(
            "Permissions-Policy",
            "camera=(), microphone=(self), geolocation=(), payment=()",
          );
          res.setHeader("X-Robots-Tag", "noindex, nofollow");
        }
        res.setHeader(
          "Content-Security-Policy",
          dictation
            ? "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'"
            : `default-src 'none'; script-src 'self' ${hashes[file] || ""}; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'`,
        );
        res.setHeader("Content-Type", type);
        res.setHeader(
          "Cache-Control",
          file.startsWith("_next/static/")
            ? "public,max-age=31536000,immutable"
            : "no-cache",
        );
        if (req.method === "HEAD") {
          res.end();
          return;
        }
        createReadStream(full)
          .on("error", () => res.destroy())
          .pipe(res);
      } catch {
        console.error("REQUEST_FAILED");
        if (!res.headersSent) json(res, 503);
        else res.destroy();
      }
    },
  );
}
