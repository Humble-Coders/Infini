import type { TestimonialDoc, WithId } from "@/lib/types";
import { getStoredPublishedTestimonials } from "./testimonialsStorage";
import { cachedContent } from "./contentCache";

/** All published testimonials, in display order. */
async function getPublishedTestimonialsUncached(): Promise<WithId<TestimonialDoc>[]> {
  try {
    return await getStoredPublishedTestimonials();
  } catch (err) {
    console.error("[getPublishedTestimonialsUncached] error:", err);
    return [];
  }
}

/* Cached across requests until content is published; see contentCache.ts. */
export const getPublishedTestimonials = cachedContent("getPublishedTestimonials", getPublishedTestimonialsUncached);

