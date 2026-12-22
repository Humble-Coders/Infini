import "server-only";

import { PLACEHOLDER_PHOTOS } from "@/lib/constants/placeholderPhotos";
import type { SitePhotos, SitePhotoValue } from "@/lib/types";
import { cachedContent } from "./contentCache";

/*
 * Loaded on use, never at the top of the file: every public page reads this
 * module, and with bad credentials the Admin SDK throws while loading, which
 * would take the whole site down instead of falling back to the stand-ins.
 */
async function photosDoc() {
  const { adminDb } = await import("@/backend/firebase/admin");
  return adminDb.collection("settings").doc("sitePhotos");
}

/** The admin's photos, read live. Throws when Firestore can't be reached. */
export async function getStoredSitePhotos(): Promise<SitePhotos> {
  const data = (await (await photosDoc()).get()).data() ?? {};
  // Firestore data is untyped at runtime: only complete entries for known photos count.
  return Object.fromEntries(
    PLACEHOLDER_PHOTOS.flatMap(({ id }) => {
      const value = data[id] as Partial<SitePhotoValue> | undefined;
      return typeof value?.src === "string" && value.src && typeof value.alt === "string"
        ? [[id, { src: value.src, alt: value.alt }]]
        : [];
    })
  );
}

export async function saveSitePhoto(id: string, photo: SitePhotoValue): Promise<void> {
  await (await photosDoc()).set({ [id]: photo }, { merge: true });
}

/** Back to the stand-in. */
export async function removeSitePhoto(id: string): Promise<void> {
  const { FieldValue } = await import("firebase-admin/firestore");
  await (await photosDoc()).set({ [id]: FieldValue.delete() }, { merge: true });
}

export const isPlaceholderPhotoId = (id: string) => PLACEHOLDER_PHOTOS.some((photo) => photo.id === id);

/* Cached across requests until content is published; see contentCache.ts. */
const getCachedSitePhotos = cachedContent("getSitePhotos", getStoredSitePhotos);

/** For public pages. The stand-ins show only when Firestore can't be reached and nothing is cached yet. */
export async function getSitePhotos(): Promise<SitePhotos> {
  try {
    return await getCachedSitePhotos();
  } catch (error) {
    console.error("[sitePhotos] could not load, showing stand-ins:", (error as Error)?.message);
    return {};
  }
}
