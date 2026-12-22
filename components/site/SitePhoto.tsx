"use client";

import { createContext, useContext, type ReactNode } from "react";
import Image, { type ImageProps } from "next/image";
import { placeholderPhotoId } from "@/lib/constants/placeholderPhotos";
import type { SitePhotos } from "@/lib/types";

const SitePhotosContext = createContext<SitePhotos>({});

/** Hands the admin's photos to every SitePhoto below it; set once in SiteShell. */
export function SitePhotosProvider({ photos, children }: { photos: SitePhotos; children: ReactNode }) {
  return <SitePhotosContext.Provider value={photos}>{children}</SitePhotosContext.Provider>;
}

/**
 * next/image for public pages. If `src` is a stand-in photo the admin has
 * replaced (Site Content → Photos), theirs is shown with their description;
 * any other image passes straight through. Decorative images (alt="") stay so.
 */
export default function SitePhoto({ src, alt, ...props }: ImageProps) {
  const photos = useContext(SitePhotosContext);
  const id = typeof src === "string" ? placeholderPhotoId(src) : null;
  const own = id ? photos[id] : undefined;
  return <Image {...props} src={own?.src ?? src} alt={own && alt ? own.alt : alt} />;
}
