/** An admin's own photo standing in for one placeholder. */
export interface SitePhotoValue {
  src: string;
  /** What the photo shows, for screen readers and search engines. */
  alt: string;
}

/** `settings/sitePhotos`: placeholder photo id → the photo that replaces it. */
export type SitePhotos = Record<string, SitePhotoValue>;
