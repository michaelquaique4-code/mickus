import { createServerFn } from "@tanstack/react-start";

/** The public address this request was served from, so link previews can use absolute image URLs. */
export const getSiteOrigin = createServerFn({ method: "GET" }).handler(async () => {
  const { requestOrigin } = await import("./rate-limit.server");
  return requestOrigin("http://localhost");
});
