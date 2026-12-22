import { getStoredPublishedTestimonials } from "./testimonialsStorage";
import { cachedContent } from "./contentCache";

/**
 * All published testimonials, in display order. Cached across requests until
 * content is published (see contentCache.ts); throws when Firestore can't be
 * reached and nothing is cached yet.
 */
export const getPublishedTestimonials = cachedContent("getPublishedTestimonials", getStoredPublishedTestimonials);
