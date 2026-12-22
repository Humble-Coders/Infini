import { cache } from "react";
import { DEFAULT_SETTINGS, getStoredSettingsDoc, toSettingsDoc } from "./companySettingsStorage";
import type { SettingsDoc } from "@/lib/types";
import { cachedContent } from "./contentCache";

/* Cached across requests until content is published; see contentCache.ts. */
const getCachedSettings = cachedContent("getSettings", getStoredSettingsDoc);

/**
 * Global site settings, contact info, social links, nav, default SEO, cookie banner copy.
 * Every page needs them, so when Firestore can't be reached and nothing is
 * cached yet, the built-in company details stand in.
 */
export const getSettings = cache(async (): Promise<SettingsDoc> => {
  try {
    return await getCachedSettings();
  } catch {
    return toSettingsDoc(DEFAULT_SETTINGS);
  }
});
