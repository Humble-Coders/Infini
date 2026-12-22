import { readPublishedOrDenied } from "./firestore";
import type { ComponentTypeDoc, WithId } from "@/lib/types";
import { cachedContent } from "./contentCache";

/**
 * All published component types, in display order. Cached across requests until content is
 * published; see contentCache.ts. Throws when Firestore can't be reached and
 * nothing is cached. The lookups below use this list, so they share its copy.
 */
export const getPublishedComponentTypes = cachedContent("getPublishedComponentTypes", () => readPublishedOrDenied<ComponentTypeDoc>("componentTypes"));

/** A single published component type by slug, or null if it doesn't exist or isn't published. */
export async function getComponentTypeBySlug(slug: string): Promise<WithId<ComponentTypeDoc> | null> {
  return (await getPublishedComponentTypes()).find((type) => type.slug === slug) ?? null;
}

/** All published component type slugs, for the sitemap. */
export async function getPublishedComponentTypeSlugs(): Promise<string[]> {
  return (await getPublishedComponentTypes()).map((type) => type.slug);
}

/** Published component types matching a list of slugs, in the collection's own order. */
export async function getComponentTypesBySlugs(slugs: string[]): Promise<WithId<ComponentTypeDoc>[]> {
  if (slugs.length === 0) return [];
  return (await getPublishedComponentTypes()).filter((type) => slugs.includes(type.slug));
}
