import { doc, getDocFromServer } from "firebase/firestore";
import { requireDb } from "./firestore";
import type { FirestoreTimestamp } from "@/lib/types";
import { cachedContent } from "./contentCache";

export type LegalPageId = "privacy" | "terms";

/**
 * `pages/privacy` and `pages/terms`: a title plus a Markdown body, edited in
 * the admin dashboard (Legal pages). Stored in `pages` because that
 * collection is already publicly readable under the security rules.
 */
export interface LegalPageDoc {
  kind: "legal";
  title: string;
  body: string;
  description?: string;
  updatedAt?: FirestoreTimestamp | null;
}

/**
 * Null when the page hasn't been written. Throws when Firestore can't be reached
 * and nothing is cached: an outage must not look like a page that doesn't exist.
 * Cached across requests until content is published; see contentCache.ts.
 */
export const getLegalPage = cachedContent("getLegalPage", async (id: LegalPageId): Promise<LegalPageDoc | null> => {
  const snap = await getDocFromServer(doc(requireDb(), "pages", id));
  const data = snap.data() as LegalPageDoc | undefined;
  return data?.kind === "legal" && data.body ? data : null;
});
