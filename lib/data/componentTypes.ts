import { collection, getDocs, limit, query, where } from "firebase/firestore";
import { requireDb } from "./firestore";
import type { ComponentTypeDoc, WithId } from "@/lib/types";
import { cachedContent } from "./contentCache";

const COLLECTION = "componentTypes";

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

/** All published component types, in display order. */
async function getPublishedComponentTypesUncached(): Promise<WithId<ComponentTypeDoc>[]> {
  return safe(COLLECTION, async () => {
    const snap = await getDocs(
      query(collection(requireDb(), COLLECTION), where("published", "==", true))
    );
    const docs = snap.docs.map((d) => ({ id: d.id, ...(d.data() as ComponentTypeDoc) }));
    return docs.sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  }, []);
}

/** A single published component type by slug, or null if it doesn't exist or isn't published. */
async function getComponentTypeBySlugUncached(slug: string): Promise<WithId<ComponentTypeDoc> | null> {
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
    return found ? { id: found.id, ...(found.data() as ComponentTypeDoc) } : null;
  }, null);
}

/** All published component-type slugs, for generateStaticParams. */
async function getPublishedComponentTypeSlugsUncached(): Promise<string[]> {
  const types = await getPublishedComponentTypes();
  return types.map((type) => type.slug);
}

/** Published component types matching a list of slugs, in the collection's own order. */
async function getComponentTypesBySlugsUncached(slugs: string[]): Promise<WithId<ComponentTypeDoc>[]> {
  if (slugs.length === 0) return [];
  const all = await getPublishedComponentTypes();
  return all.filter((type) => slugs.includes(type.slug));
}

/* Cached across requests until content is published; see contentCache.ts. */
export const getPublishedComponentTypes = cachedContent("getPublishedComponentTypes", getPublishedComponentTypesUncached);
export const getComponentTypeBySlug = cachedContent("getComponentTypeBySlug", getComponentTypeBySlugUncached);
export const getPublishedComponentTypeSlugs = cachedContent("getPublishedComponentTypeSlugs", getPublishedComponentTypeSlugsUncached);
export const getComponentTypesBySlugs = cachedContent("getComponentTypesBySlugs", getComponentTypesBySlugsUncached);
