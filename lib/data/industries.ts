import { cache } from "react";
import { readPublished } from "./firestore";
import type { IndustryDoc, WithId } from "@/lib/types";

const COLLECTION = "industries";

// TEMP DEMO, random placeholder photos for the hero carousel, keyed by
// slug so each industry gets a stable (but unrelated) image. Delete this
// map and its use below, once real photography is supplied.
const unsplash = (id: string, w = 1600) =>
  `https://images.unsplash.com/${id}?q=80&w=${w}&auto=format&fit=crop`;

/*
 * One distinct image per industry, matched to that industry's actual subject.
 *
 * Two rules learned the hard way. Seeded picsum URLs return whatever photo the
 * seed maps to, which is how aerospace ended up showing a street scene. And an
 * Unsplash ID is only used here once it has been seen to load, because an
 * unverified ID 404s silently and leaves an empty frame; every ID below is one
 * already serving elsewhere on the site.
 */
const DEMO_HERO_IMAGES: Record<string, string> = {
  "cutting-tools": "/images/placeholders/gallery-05-carbide-drills.jpg",
  // Forging and die work on the shop floor.
  "forge-stamping-die": unsplash("photo-1504328345606-18bbc8c9d7d1"),
  // Two mould halves with polished cavities, which is the injection-tooling subject exactly.
  "plastic-injection-molds": "/images/placeholders/gallery-04-die-halves.jpg",
  "medical-implants": "/images/placeholders/gallery-03-knee-implant.jpg",
  aerospace: "/images/placeholders/gallery-01-turbine-ring.jpg",
  "additive-manufacturing": "/images/placeholders/gallery-06-additive-ring.jpg",
  "gears-transmission": "/images/placeholders/gallery-02-spur-gear.jpg",
  // Metal powder in a build chamber: the powder itself is the subject here.
  "powder-metallurgy": unsplash("photo-1611117775350-ac3950990985"),
};

import { buildIndustries } from "@/backend/scripts/content";
import { cachedContent } from "./contentCache";

function withHeroImage(industry: WithId<IndustryDoc>): WithId<IndustryDoc> {
  return { ...industry, hero: { ...industry.hero, image: industry.hero?.image || DEMO_HERO_IMAGES[industry.slug] || "" } };
}

/** INFINI's own industry copy, as shipped with the site. */
function builtInIndustries(): WithId<IndustryDoc>[] {
  return buildIndustries().map((industry) => withHeroImage({ id: industry.slug, ...industry } as WithId<IndustryDoc>));
}

/* Cached across requests until content is published; see contentCache.ts. */
const getStoredIndustries = cachedContent("getPublishedIndustries", async () =>
  (await readPublished<IndustryDoc>(COLLECTION)).map(withHeroImage)
);

/**
 * All published industries, in display order. The built-in copy stands in until
 * the database has some, and when it can't be reached with nothing cached yet.
 */
export const getPublishedIndustries = cache(async (): Promise<WithId<IndustryDoc>[]> => {
  try {
    const stored = await getStoredIndustries();
    if (stored.length > 0) return stored;
  } catch (error) {
    console.error("[industries] could not load, showing the built-in copy:", (error as Error)?.message);
  }
  return builtInIndustries();
});

/*
 * Single industries come out of the cached list, so in an outage a page nobody
 * has opened yet still shows the admin's version.
 */

/** A single industry by slug, or null if there is none. */
export async function getIndustryBySlug(slug: string): Promise<WithId<IndustryDoc> | null> {
  const matches = (industry: WithId<IndustryDoc>) => industry.slug === slug;
  return (await getPublishedIndustries()).find(matches) ?? builtInIndustries().find(matches) ?? null;
}

/** An industry by its own document ID, for resolving relatedIndustry-style references. */
export async function getIndustryById(id: string): Promise<WithId<IndustryDoc> | null> {
  const matches = (industry: WithId<IndustryDoc>) => industry.id === id;
  return (await getPublishedIndustries()).find(matches) ?? builtInIndustries().find(matches) ?? null;
}

/** All published industry slugs, for the sitemap. */
export async function getPublishedIndustrySlugs(): Promise<string[]> {
  return (await getPublishedIndustries()).map((industry) => industry.slug);
}
