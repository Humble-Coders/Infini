import { readPublishedOrDenied } from "./firestore";
import type { BenefitDoc, WithId } from "@/lib/types";
import { cachedContent } from "./contentCache";

/**
 * All published benefits, in display order. Cached across requests until content is
 * published; see contentCache.ts. Throws when Firestore can't be reached and
 * nothing is cached. The lookups below use this list, so they share its copy.
 */
export const getPublishedBenefits = cachedContent("getPublishedBenefits", () => readPublishedOrDenied<BenefitDoc>("benefits"));

/** A single published benefit by slug, or null if it doesn't exist or isn't published. */
export async function getBenefitBySlug(slug: string): Promise<WithId<BenefitDoc> | null> {
  return (await getPublishedBenefits()).find((benefit) => benefit.slug === slug) ?? null;
}

/** All published benefit slugs, for the sitemap. */
export async function getPublishedBenefitSlugs(): Promise<string[]> {
  return (await getPublishedBenefits()).map((benefit) => benefit.slug);
}

/** Published benefits matching a list of slugs, in the collection's own order. */
export async function getBenefitsBySlugs(slugs: string[]): Promise<WithId<BenefitDoc>[]> {
  if (slugs.length === 0) return [];
  return (await getPublishedBenefits()).filter((benefit) => slugs.includes(benefit.slug));
}
