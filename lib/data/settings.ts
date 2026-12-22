import { getStoredSettingsDoc } from "./companySettingsStorage";
import type { SettingsDoc } from "@/lib/types";
import { cachedContent } from "./contentCache";

/**
 * Global site settings, contact info, social links, nav, default SEO, cookie banner copy.
 * Uses resilient dual-layer storage (Google Cloud Firestore in production, persisted local file in development).
 */
async function getSettingsUncached(): Promise<SettingsDoc> {
  return await getStoredSettingsDoc();
}

/* Cached across requests until content is published; see contentCache.ts. */
export const getSettings = cachedContent("getSettings", getSettingsUncached);
