import type { NewsDoc, WithId } from "@/lib/types";
import {
  getStoredPublishedNews,
  getStoredNewsBySlug,
  getStoredPublishedNewsSlugs,
} from "./newsStorage";
import { cachedContent } from "./contentCache";

/** All published news posts, newest first. */
async function getPublishedNewsUncached(): Promise<WithId<NewsDoc>[]> {
  try {
    return await getStoredPublishedNews();
  } catch (err) {
    console.error("[getPublishedNewsUncached] error:", err);
    return [];
  }
}

/** A single published news post by slug, or null. */
async function getNewsBySlugUncached(slug: string): Promise<WithId<NewsDoc> | null> {
  try {
    return await getStoredNewsBySlug(slug);
  } catch (err) {
    console.error("[getNewsBySlugUncached] error:", err);
    return null;
  }
}

/** All published news slugs, for generateStaticParams. */
async function getPublishedNewsSlugsUncached(): Promise<string[]> {
  try {
    return await getStoredPublishedNewsSlugs();
  } catch (err) {
    console.error("[getPublishedNewsSlugsUncached] error:", err);
    return [];
  }
}

/* Cached across requests until content is published; see contentCache.ts. */
export const getPublishedNews = cachedContent("getPublishedNews", getPublishedNewsUncached);
export const getNewsBySlug = cachedContent("getNewsBySlug", getNewsBySlugUncached);
export const getPublishedNewsSlugs = cachedContent("getPublishedNewsSlugs", getPublishedNewsSlugsUncached);
