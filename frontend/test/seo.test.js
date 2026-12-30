import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { studioPages } from "../seo.mjs";
import { origin, pages } from "../src/seo.js";

function output() {
  const source = readFileSync(new URL("../index.html", import.meta.url), "utf8");
  const files = { "index.html": { source } };
  studioPages().generateBundle.call({
    emitFile(file) { files[file.fileName] = file; },
  }, {}, files);
  return files;
}

test("every public page has independent share metadata and a canonical sitemap URL", () => {
  const files = output();
  const titles = new Set();
  const sitemap = files["sitemap.xml"].source;
  for (const [path, page] of Object.entries(pages)) {
    if (page.private) continue;
    const url = origin + path;
    const html = files[(path.slice(1) || "index") + ".html"].source;
    const title = html.match(/<title>(.*?)<\/title>/)[1];
    assert.ok(!titles.has(title));
    titles.add(title);
    assert.ok(html.includes(`rel="canonical" href="${url}"`));
    assert.ok(html.includes(`property="og:url" content="${url}"`));
    assert.ok(html.includes('name="twitter:card" content="summary_large_image"'));
    assert.ok(html.includes(page.description));
    const schema = JSON.parse(html.match(/<script id="aura-schema"[^>]*>(.*?)<\/script>/)[1]);
    assert.ok(schema["@graph"].some(item => item["@type"] === "WebPage" && item.url === url));
    assert.ok(sitemap.includes(`<loc>${url}</loc>`));
  }
  assert.equal(titles.size, 5);
  assert.ok(files["robots.txt"].source.includes(`Sitemap: ${origin}/sitemap.xml`));
});

test("admin and booking lookup stay out of search and structured data", () => {
  const files = output();
  for (const path of ["admin", "lookup"]) {
    const html = files[path + ".html"].source;
    assert.match(html, /name="robots" content="noindex, nofollow"/);
    assert.doesNotMatch(html, /application\/ld\+json/);
    assert.ok(!files["sitemap.xml"].source.includes("/" + path));
  }
});
