import {
  getStoredPublishedCaseStudies,
  getStoredCaseStudyBySlug,
  getStoredCaseStudiesByIndustry,
  getStoredPublishedCaseStudySlugs,
} from "./caseStudiesStorage";
import { cachedContent } from "./contentCache";

/*
 * Cached across requests until content is published; see contentCache.ts.
 *
 * These throw when Firestore can't be reached and nothing is cached yet. A page
 * about case studies then fails, so search engines come back later, and a page
 * that only features them leaves that section out.
 */

/** All published case studies, newest first. */
export const getPublishedCaseStudies = cachedContent("getPublishedCaseStudies", getStoredPublishedCaseStudies);
/** A single published case study by slug, or null if there is none. */
export const getCaseStudyBySlug = cachedContent("getCaseStudyBySlug", getStoredCaseStudyBySlug);
/** Published case studies cross-linked to a given industry, for that industry's page. */
export const getCaseStudiesByIndustry = cachedContent("getCaseStudiesByIndustry", getStoredCaseStudiesByIndustry);
/** All published case study slugs. */
export const getPublishedCaseStudySlugs = cachedContent("getPublishedCaseStudySlugs", getStoredPublishedCaseStudySlugs);
