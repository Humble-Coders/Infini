import {
  getStoredPublishedNews,
  getStoredNewsBySlug,
  getStoredPublishedNewsSlugs,
} from "./newsStorage";
import { cachedContent } from "./contentCache";

/*
 * Cached across requests until content is published; see contentCache.ts.
 * These throw when Firestore can't be reached and nothing is cached yet.
 */

/** All published news posts, newest first. */
export const getPublishedNews = cachedContent("getPublishedNews", getStoredPublishedNews);
/** A single published news post by slug, or null if there is none. */
export const getNewsBySlug = cachedContent("getNewsBySlug", getStoredNewsBySlug);
/** All published news slugs. */
export const getPublishedNewsSlugs = cachedContent("getPublishedNewsSlugs", getStoredPublishedNewsSlugs);
