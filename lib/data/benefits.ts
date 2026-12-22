import { collection, getDocs, limit, query, where } from "firebase/firestore";
import { requireDb } from "./firestore";
import type { BenefitDoc, WithId } from "@/lib/types";
import { cachedContent } from "./contentCache";

const COLLECTION = "benefits";

/**
 * Firestore denies reads for a collection with no deployed rule, which would
 * otherwise turn a missing deploy into a 500 on a public page. The rules for
 * this collection live in backend/firestore.rules; until they are deployed the
 * axis simply renders its empty state.
 */
async function safe<T>(label: string, run: () => Promise<T>, fallback: T): Promise<T> {
  try {
    return await run();
  } catch (error) {
    console.warn(`[${label}] Firestore issue:`, (error as Error)?.message || error);
    return fallback;
  }
}

/** All published benefits, in display order. */
async function getPublishedBenefitsUncached(): Promise<WithId<BenefitDoc>[]> {
  return safe(COLLECTION, async () => {
    const snap = await getDocs(
      query(collection(requireDb(), COLLECTION), where("published", "==", true))
    );
    const docs = snap.docs.map((d) => ({ id: d.id, ...(d.data() as BenefitDoc) }));
    return docs.sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  }, []);
}

/** A single published benefit by slug, or null if it doesn't exist or isn't published. */
async function getBenefitBySlugUncached(slug: string): Promise<WithId<BenefitDoc> | null> {
  return safe(COLLECTION, async () => {
    const snap = await getDocs(
      query(
        collection(requireDb(), COLLECTION),
        where("slug", "==", slug),
        where("published", "==", true),
        limit(1)
      )
    );
    const found = snap.docs[0];
    return found ? { id: found.id, ...(found.data() as BenefitDoc) } : null;
  }, null);
}

/** All published benefit slugs, for generateStaticParams. */
async function getPublishedBenefitSlugsUncached(): Promise<string[]> {
  const benefits = await getPublishedBenefits();
  return benefits.map((benefit) => benefit.slug);
}

/**
 * Published benefits matching a list of slugs, in the collection's own order.
 *
 * Filtered in memory rather than with an `in` query: the list is short, `in` is
 * capped at 30 values, and this keeps one round trip for the whole axis.
 */
async function getBenefitsBySlugsUncached(slugs: string[]): Promise<WithId<BenefitDoc>[]> {
  if (slugs.length === 0) return [];
  const all = await getPublishedBenefits();
  return all.filter((benefit) => slugs.includes(benefit.slug));
}

/* Cached across requests until content is published; see contentCache.ts. */
export const getPublishedBenefits = cachedContent("getPublishedBenefits", getPublishedBenefitsUncached);
export const getBenefitBySlug = cachedContent("getBenefitBySlug", getBenefitBySlugUncached);
export const getPublishedBenefitSlugs = cachedContent("getPublishedBenefitSlugs", getPublishedBenefitSlugsUncached);
export const getBenefitsBySlugs = cachedContent("getBenefitsBySlugs", getBenefitsBySlugsUncached);
