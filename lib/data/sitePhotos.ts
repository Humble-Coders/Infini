import "server-only";

import { adminDb } from "@/backend/firebase/admin";
import { PLACEHOLDER_PHOTOS } from "@/lib/constants/placeholderPhotos";
import type { SitePhotos, SitePhotoValue } from "@/lib/types";
import { cachedContent } from "./contentCache";

const doc = () => adminDb.collection("settings").doc("sitePhotos");

/** The admin's photos, read live. Throws when Firestore can't be reached. */
export async function getStoredSitePhotos(): Promise<SitePhotos> {
  const data = (await doc().get()).data() ?? {};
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
  await doc().set({ [id]: photo }, { merge: true });
}

/** Back to the stand-in. */
export async function removeSitePhoto(id: string): Promise<void> {
  const { FieldValue } = await import("firebase-admin/firestore");
  await doc().set({ [id]: FieldValue.delete() }, { merge: true });
}

export const isPlaceholderPhotoId = (id: string) => PLACEHOLDER_PHOTOS.some((photo) => photo.id === id);

async function getSitePhotosUncached(): Promise<SitePhotos> {
  try {
    return await getStoredSitePhotos();
  } catch (error) {
    console.error("[sitePhotos] could not load, showing stand-ins:", (error as Error)?.message);
    return {};
  }
}

/** For public pages. */
export const getSitePhotos = cachedContent("getSitePhotos", getSitePhotosUncached);
