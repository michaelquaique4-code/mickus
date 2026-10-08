import { createFileRoute } from "@tanstack/react-router";

const STATIC_PATHS = [
  "/",
  "/shop",
  "/finder",
  "/trade-in",
  "/about",
  "/contact",
  "/delivery-warranty",
  "/privacy",
];

const escapeXml = (value: string) =>
  value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

// Lets search engines find every live series and device without crawling the whole shop.
export const Route = createFileRoute("/sitemap.xml")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const { requestOrigin } = await import("@/lib/rate-limit.server");
        const { listSeries, getSeriesDetail } = await import("@/lib/catalog.server");
        const origin = requestOrigin(request.url);

        const paths = [...STATIC_PATHS];
        const series = await listSeries();
        const details = await Promise.all(series.map((s) => getSeriesDetail(s.slug)));
        for (const detail of details) {
          if (!detail) continue;
          paths.push(`/shop/${detail.series.slug}`);
          for (const device of detail.devices)
            paths.push(`/shop/${detail.series.slug}/${device.slug}`);
        }

        const body = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${paths.map((p) => `  <url><loc>${escapeXml(origin + p)}</loc></url>`).join("\n")}
</urlset>`;

        return new Response(body, {
          headers: {
            "Content-Type": "application/xml; charset=utf-8",
            "Cache-Control": "public, max-age=3600",
          },
        });
      },
    },
  },
});
