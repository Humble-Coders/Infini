import { collection, getDocsFromServer, query, where, type Firestore } from "firebase/firestore";
import { db } from "@/lib/firebase/client";
import type { WithId } from "@/lib/types";

/** Throws loudly at read time rather than silently rendering empty content. */
export function requireDb(): Firestore {
  if (!db) {
    throw new Error(
      "Firestore is not configured. Copy .env.example to .env and set the NEXT_PUBLIC_FIREBASE_* keys."
    );
  }
  return db;
}

/**
 * Every published document of a collection, in display order. Throws when
 * Firestore can't be reached, so the cache keeps its last good copy
 * (contentCache.ts).
 *
 * Public reads use the `...FromServer` variants for that reason. While offline,
 * plain `getDocs` answers from the SDK's in-memory copy, and on a server that
 * has just started that copy is empty: the outage would look like "no content".
 */
export async function readPublished<T extends { order?: number }>(name: string): Promise<WithId<T>[]> {
  const snap = await getDocsFromServer(query(collection(requireDb(), name), where("published", "==", true)));
  return snap.docs
    .map((d) => ({ id: d.id, ...(d.data() as T) }))
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
}

/**
 * The same, for collections whose security rule may not be deployed yet. Without
 * a rule Firestore denies the read; that means "nothing published", not an outage.
 */
export async function readPublishedOrDenied<T extends { order?: number }>(name: string): Promise<WithId<T>[]> {
  try {
    return await readPublished<T>(name);
  } catch (error) {
    if ((error as { code?: string }).code !== "permission-denied") throw error;
    console.warn(`[${name}] no read access, are the Firestore rules deployed?`);
    return [];
  }
}
