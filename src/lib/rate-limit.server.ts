// SERVER ONLY — small in-memory limiter for public, unauthenticated endpoints.
// Best effort: counters live per server instance, so this blunts casual abuse
// (form spam, runaway AI-finder calls) but is not a substitute for edge rate limiting.
import { getRequest } from "@tanstack/react-start/server";

type Bucket = { count: number; resetAt: number };
const buckets = new Map<string, Bucket>();

function clientId() {
  const headers = getRequest()?.headers;
  const forwarded = headers?.get("cf-connecting-ip") ?? headers?.get("x-forwarded-for") ?? "";
  return forwarded.split(",")[0]?.trim() || "unknown";
}

/** Throws a customer-safe error once `max` calls were made inside `windowMs`. */
export function rateLimit(scope: string, max: number, windowMs: number) {
  const now = Date.now();
  const key = `${scope}:${clientId()}`;
  const bucket = buckets.get(key);

  if (!bucket || bucket.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
  } else if (++bucket.count > max) {
    throw new Error("Too many requests. Please wait a moment and try again.");
  }

  if (buckets.size > 5000) {
    for (const [k, b] of buckets) if (b.resetAt <= now) buckets.delete(k);
  }
}

/** Origin this request was served from — used for Paystack's return URL instead of trusting the browser. */
export function requestOrigin(fallback: string) {
  const configured = process.env["SITE_URL"];
  if (configured) return configured.replace(/\/+$/, "");

  const request = getRequest();
  const headers = request?.headers;
  const host = headers?.get("x-forwarded-host") ?? headers?.get("host");
  if (request && host) {
    const proto =
      headers?.get("x-forwarded-proto") ?? new URL(request.url).protocol.replace(":", "");
    return `${proto}://${host}`;
  }
  return new URL(fallback).origin;
}
