import "server-only";

import { cache } from "react";
import { revalidatePath, revalidateTag, unstable_cache } from "next/cache";

/*
 * Published content, cached across requests.
 *
 * Every page is rendered per request, because its Content-Security-Policy
 * carries a fresh nonce (see middleware.ts). Without this layer each visit would
 * also re-read Firestore; with it a visit costs no reads until the content is
 * published again or the window below runs out.
 *
 * Publishing calls `revalidatePublicContent()`, so edits go live at once.
 */
const CONTENT_TAG = "public-content";
/*
 * Vercel shares one cache between servers. Firebase App Hosting keeps one per
 * server, and publishing refreshes only the server that handled it, so there the
 * window is short: every server catches up within a minute.
 */
const MAX_AGE_SECONDS = process.env.VERCEL ? 600 : 60;

/** Firestore retries for about 45 seconds before it gives up. No visitor should wait that long. */
const READ_TIMEOUT_MS = 10_000;

async function withTimeout<Result>(name: string, read: Promise<Result>): Promise<Result> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error(`${name}: no answer in ${READ_TIMEOUT_MS / 1000} seconds`)), READ_TIMEOUT_MS);
  });
  try {
    return await Promise.race([read, timeout]);
  } finally {
    clearTimeout(timer);
  }
}

/** Vercel keeps this cache across deploys; keying it by release stops new code reading old shapes. */
const RELEASE = process.env.VERCEL_GIT_COMMIT_SHA ?? "local";

/*
 * The cache stores JSON, which would strip `.toDate()` off every Firestore
 * Timestamp and break every date on the site. Dates are packed on the way in
 * and handed back in the `FirestoreTimestamp` shape (lib/types/common.ts).
 */
const DATE_KEY = "__contentDate";

function hasToDate(value: object): value is { toDate(): Date } {
  return typeof (value as { toDate?: unknown }).toDate === "function";
}

function pack(value: unknown): unknown {
  if (value === null || typeof value !== "object") return value;
  if (hasToDate(value)) {
    const date = value.toDate();
    return { [DATE_KEY]: Number.isNaN(date.getTime()) ? null : date.toISOString() };
  }
  if (Array.isArray(value)) return value.map(pack);
  return Object.fromEntries(Object.entries(value).map(([key, entry]) => [key, pack(entry)]));
}

function unpack(value: unknown): unknown {
  if (value === null || typeof value !== "object") return value;
  if (Array.isArray(value)) return value.map(unpack);
  if (DATE_KEY in value) {
    const iso = (value as Record<string, string | null>)[DATE_KEY];
    return { toDate: () => new Date(iso ?? NaN) };
  }
  return Object.fromEntries(Object.entries(value).map(([key, entry]) => [key, unpack(entry)]));
}

/**
 * Wraps a read of published content in the shared cache, plus React's
 * per-request `cache()` so a page and its `generateMetadata` share one lookup.
 * `name` must be unique per accessor. Development always reads live.
 *
 * `read` has to throw when it fails. A failure is never cached: visitors keep
 * getting the last good answer, and only without one does the error reach the
 * page. Returning an empty list instead would replace the good answer.
 */
export function cachedContent<Args extends unknown[], Result>(
  name: string,
  read: (...args: Args) => Promise<Result>
): (...args: Args) => Promise<Result> {
  if (process.env.NODE_ENV !== "production") return cache(read);

  const stored = unstable_cache(async (...args: Args) => pack(await withTimeout(name, read(...args))), [CONTENT_TAG, RELEASE, name], {
    revalidate: MAX_AGE_SECONDS,
    tags: [CONTENT_TAG],
  });
  return cache(async (...args: Args) => unpack(await stored(...args)) as Result);
}

/** Call after any content write: the next visit to every page sees the change. */
export function revalidatePublicContent() {
  revalidateTag(CONTENT_TAG);
  revalidatePath("/", "layout");
  revalidatePath("/sitemap.xml");
}
