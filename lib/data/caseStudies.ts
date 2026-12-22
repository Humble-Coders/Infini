import type { CaseStudyDoc, WithId } from "@/lib/types";
import {
  getStoredPublishedCaseStudies,
  getStoredCaseStudyBySlug,
  getStoredCaseStudiesByIndustry,
  getStoredPublishedCaseStudySlugs,
} from "./caseStudiesStorage";
import { cachedContent } from "./contentCache";

/** All published case studies, newest first. */
async function getPublishedCaseStudiesUncached(): Promise<WithId<CaseStudyDoc>[]> {
  try {
    return await getStoredPublishedCaseStudies();
  } catch (err) {
    console.error("[getPublishedCaseStudiesUncached] error:", err);
    return [];
  }
}

/** A single published case study by slug, or null. */
async function getCaseStudyBySlugUncached(slug: string): Promise<WithId<CaseStudyDoc> | null> {
  try {
    return await getStoredCaseStudyBySlug(slug);
  } catch (err) {
    console.error("[getCaseStudyBySlugUncached] error:", err);
    return null;
  }
}

/** Published case studies cross-linked to a given industry, for that industry's page. */
async function getCaseStudiesByIndustryUncached(industryId: string): Promise<WithId<CaseStudyDoc>[]> {
  try {
    return await getStoredCaseStudiesByIndustry(industryId);
  } catch (err) {
    console.error("[getCaseStudiesByIndustryUncached] error:", err);
    return [];
  }
}

/** All published case study slugs, for generateStaticParams. */
async function getPublishedCaseStudySlugsUncached(): Promise<string[]> {
  try {
    return await getStoredPublishedCaseStudySlugs();
  } catch (err) {
    console.error("[getPublishedCaseStudySlugsUncached] error:", err);
    return [];
  }
}

/* Cached across requests until content is published; see contentCache.ts. */
export const getPublishedCaseStudies = cachedContent("getPublishedCaseStudies", getPublishedCaseStudiesUncached);
export const getCaseStudyBySlug = cachedContent("getCaseStudyBySlug", getCaseStudyBySlugUncached);
export const getCaseStudiesByIndustry = cachedContent("getCaseStudiesByIndustry", getCaseStudiesByIndustryUncached);
export const getPublishedCaseStudySlugs = cachedContent("getPublishedCaseStudySlugs", getPublishedCaseStudySlugsUncached);
