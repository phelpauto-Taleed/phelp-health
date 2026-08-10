import { j as jsxRuntimeExports } from "./index-DYgF3ZOO.js";
function SitemapXml() {
  const baseUrl = typeof window !== "undefined" ? window.location.origin : "https://phelp.ai";
  const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>${baseUrl}/</loc>
  </url>
  <url>
    <loc>${baseUrl}/resources</loc>
  </url>
</urlset>`;
  return /* @__PURE__ */ jsxRuntimeExports.jsx(
    "pre",
    {
      className: "font-mono text-foreground bg-background whitespace-pre-wrap p-4 text-xs",
      "data-ocid": "sitemap.xml.page",
      children: sitemap
    }
  );
}
export {
  SitemapXml as default
};
