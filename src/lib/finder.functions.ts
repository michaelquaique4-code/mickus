import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import type { FinderResult } from "./finder-types";

export const findProducts = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) =>
    z.object({ need: z.string().trim().min(4).max(600) }).parse(input),
  )
  .handler(async ({ data }): Promise<FinderResult> => {
    // Every call spends AI credits, so cap how often one visitor can trigger it.
    (await import("./rate-limit.server")).rateLimit("finder", 8, 60_000);
    return (await import("./finder.server")).recommendProducts(data.need);
  });
