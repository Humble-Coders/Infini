import { cache } from "react";
import { collection, getDocsFromServer, orderBy, query, where } from "firebase/firestore";
import { requireDb } from "./firestore";
import type { EventDoc, WithId } from "@/lib/types";
import { cachedContent } from "./contentCache";

const COLLECTION = "events";

export interface EventBannerData {
  enabled: boolean;
  badge?: string;
  title?: string;
  location?: string;
  booth?: string;
  subtitle?: string;
  ctaText?: string;
  ctaUrl?: string;
  startDate?: string;
  endDate?: string;
  theme?: "red" | "dark" | "gold";
}

/**
 * All published events, soonest first. Throws when Firestore can't be reached
 * and nothing is cached. Cached until content is published; see contentCache.ts.
 */
export const getPublishedEvents = cachedContent("getPublishedEvents", async (): Promise<WithId<EventDoc>[]> => {
  // From the server: offline, plain getDocs answers with an empty list. See readPublished().
  const snap = await getDocsFromServer(
    query(collection(requireDb(), COLLECTION), where("published", "==", true), orderBy("startDate"))
  );
  return snap.docs.map((d) => ({ id: d.id, ...(d.data() as EventDoc) }));
});

const DAY_MS = 24 * 60 * 60 * 1000;

/** A banner shows only when enabled, titled, and not yet past its end date (kept up through the end day itself). */
function isBannerLive(banner: EventBannerData | null): banner is EventBannerData {
  if (!banner?.enabled || !banner.title?.trim()) return false;
  const end = banner.endDate ? Date.parse(banner.endDate) : NaN;
  return Number.isNaN(end) || end + DAY_MS > Date.now();
}

const getCachedBanner = cachedContent("getEventBanner", async (): Promise<EventBannerData> => {
  const { getStoredEventBanner } = await import("./eventBannerStorage");
  return getStoredEventBanner();
});

/**
 * The site-wide announcement banner, or null when it is off, its event has
 * ended, or it can't be read. The end date is checked on every visit, so a past
 * exhibition never keeps advertising itself, even from the cache.
 */
export const getEventBanner = cache(async (): Promise<EventBannerData | null> => {
  try {
    const banner = await getCachedBanner();
    return isBannerLive(banner) ? banner : null;
  } catch {
    return null;
  }
});
