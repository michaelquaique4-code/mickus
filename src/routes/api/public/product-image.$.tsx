import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/public/product-image/$")({
  server: {
    handlers: {
      GET: async ({ params }) => {
        const path = (params as { _splat?: string })._splat ?? "";
        if (!path || path.includes("..")) return new Response("Not found", { status: 404 });

        const { readProductImage } = await import("@/lib/products-admin.server");
        const file = await readProductImage(path);
        if (!file) return new Response("Not found", { status: 404 });

        return new Response(file.bytes as unknown as BodyInit, {
          headers: {
            "Content-Type": file.contentType,
            "Cache-Control": "public, max-age=31536000, immutable",
          },
        });
      },
    },
  },
});
