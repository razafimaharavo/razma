import { writeFileSync, readFileSync, renameSync } from "node:fs";
import { createHash } from "node:crypto";
import data from "../dist/content/index.js";
const { origin, languages, routes } = data;
if (new URL(origin).origin !== origin) throw Error("SITE_URL");
const pages = languages.flatMap((l) =>
  routes.map((r) => l + "/" + (r ? r + "/" : "")),
);
writeFileSync(
  "out/index.html",
  '<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>RAZMA</title><script src="/go.js"></script></head><body>' +
    languages.map((l) => '<a href="/' + l + '/">' + l + "</a>").join(" · ") +
    "</body></html>",
);
writeFileSync(
  "out/sitemap.xml",
  '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
    pages
      .map((p) => "<url><loc>" + origin + "/" + p + "</loc></url>")
      .join("") +
    "</urlset>",
);
writeFileSync(
  "out/robots.txt",
  "User-agent: *\nAllow: /\nDisallow: /api/\nSitemap: " +
    origin +
    "/sitemap.xml\n",
);
const hashes = { "dictation.html": "" };
for (const page of ["", ...pages]) {
  const file = page + "index.html";
  const html = readFileSync("out/" + file, "utf8");
  hashes[file] = [...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g)]
    .filter((m) => m[1])
    .map(
      (m) =>
        "'sha256-" + createHash("sha256").update(m[1]).digest("base64") + "'",
    )
    .join(" ");
}
const temp = "dist/manifest-" + process.pid + ".tmp";
writeFileSync(temp, JSON.stringify({ origin, hashes }));
renameSync(temp, "dist/manifest.json");
