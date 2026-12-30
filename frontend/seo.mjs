import { metadata, origin, pages, publicPages } from "./src/seo.js";

const escape = (text) => text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll('"', "&quot;");

function render(html, path) {
  const { title, url, tags, schema } = metadata(path);
  const head = [
    `<title>${escape(title)}</title>`,
    `<link rel="canonical" href="${url}" />`,
    ...Object.entries(tags).map(([key, value]) =>
      `<meta ${key.startsWith("og:") ? "property" : "name"}="${key}" content="${escape(value)}" />`),
    schema && `<script id="aura-schema" type="application/ld+json">${JSON.stringify(schema).replaceAll("<", "\\u003c")}</script>`,
    path === "/" && '<link rel="preload" as="image" href="/images/aura-camera.webp" />',
  ].filter(Boolean).join("\n    ");
  const links = publicPages.map(([href, page]) => `<a href="${href}">${page.label}</a>`);
  const fallback = `<noscript><h1>${escape(title)}</h1><p>${escape(tags.description)}</p>
    <nav>${links.join(" · ")}</nav><p>Vui lòng bật JavaScript để xem lịch và đặt chỗ.</p></noscript>`;
  return html.replace("<!--aura-head-->", head).replace("<!--aura-fallback-->", fallback);
}

function crawlFiles(emit) {
  const urls = publicPages.map(([path]) => `  <url><loc>${origin}${path}</loc></url>`);
  emit("sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.join("\n")}
</urlset>\n`);
  emit("robots.txt", `User-agent: *\nDisallow: /api/\nSitemap: ${origin}/sitemap.xml\n`);
}

export function studioPages() {
  return {
    name: "aura-pages",
    enforce: "post",
    configureServer(server) {
      crawlFiles((name, content) => {
        server.middlewares.use("/" + name, (_req, res) => {
          res.setHeader("Content-Type", name.endsWith(".xml") ? "application/xml" : "text/plain");
          res.end(content);
        });
      });
    },
    transformIndexHtml(html, ctx) {
      if (!ctx.server) return html;
      const path = new URL(ctx.originalUrl || ctx.path, origin).pathname.replace(/\/$/, "") || "/";
      return render(html, path);
    },
    generateBundle(_, bundle) {
      // Emit from Vite's final HTML so every entry uses the same hashed assets.
      const root = bundle["index.html"];
      const template = String(root.source);
      const emit = (fileName, source) => this.emitFile({ type: "asset", fileName, source });
      for (const path of Object.keys(pages)) {
        if (path !== "/") emit(path.slice(1) + ".html", render(template, path));
      }
      root.source = render(template, "/");
      crawlFiles(emit);
    },
  };
}
