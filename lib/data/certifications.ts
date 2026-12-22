import { cache } from "react";
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  orderBy,
  query,
  runTransaction,
  updateDoc,
} from "firebase/firestore";
import { readPublished, requireDb } from "./firestore";
import type { CertificationDoc, WithId } from "@/lib/types";

const COLLECTION = "certifications";

import { cachedContent } from "./contentCache";
import { hasPlaceholderNumber } from "@/lib/constants/placeholderCertificates";

/**
 * All published certifications, in display order, including expired ones. Cached
 * across requests until content is published; see contentCache.ts.
 *
 * Throws when Firestore can't be reached and nothing is cached. No built-in list
 * stands in: it could bring back a certificate an admin has taken down.
 */
export const getPublishedCertifications = cachedContent("getPublishedCertifications", async () =>
  // Stand-in numbers and dates never reach a page: see `detailsPending`.
  (await readPublished<CertificationDoc>(COLLECTION)).map((cert) =>
    hasPlaceholderNumber(cert.certificateNumber) ? { ...cert, certificateNumber: "", detailsPending: true } : cert
  )
);

/**
 * Published AND not past `validUntil`, what the public site actually
 * displays. Checked on every visit, so a certificate that runs out during an
 * outage still comes down.
 * See docs/QUESTIONS.md (T12), hiding expired certs is an interim
 * decision pending client confirmation, not a fixed requirement.
 */
export const getActiveCertifications = cache(async (): Promise<WithId<CertificationDoc>[]> => {
  const published = await getPublishedCertifications();
  const now = Date.now();
  return published.filter((cert) => {
    // A stand-in's expiry date means nothing, so it can't take the certificate down.
    if (cert.detailsPending) return true;
    const time = cert.validUntil?.toDate ? cert.validUntil.toDate().getTime() : Infinity;
    return time >= now;
  });
});

/** Active (published + not expired) certifications by document ID, in the order given, for an industry's `relatedCertIds`. */
export async function getCertificationsByIds(ids: string[]): Promise<WithId<CertificationDoc>[]> {
  if (ids.length === 0) return [];
  const byId = new Map((await getActiveCertifications()).map((cert) => [cert.id, cert]));
  return ids.map((id) => byId.get(id)).filter((cert): cert is WithId<CertificationDoc> => Boolean(cert));
}

/** Every certification regardless of published/expiry state, in display order, the admin list view. */
export async function getAllCertifications(): Promise<WithId<CertificationDoc>[]> {
  const snap = await getDocs(query(collection(requireDb(), COLLECTION), orderBy("order")));
  return snap.docs.map((d) => ({ id: d.id, ...(d.data() as CertificationDoc) }));
}

export async function getCertificationById(id: string): Promise<WithId<CertificationDoc> | null> {
  const snap = await getDoc(doc(requireDb(), COLLECTION, id));
  if (!snap.exists()) return null;
  return { id: snap.id, ...(snap.data() as CertificationDoc) };
}

/** New certifications land at the end of the display order. */
export async function createCertification(input: Omit<CertificationDoc, "order">): Promise<WithId<CertificationDoc>> {
  const existing = await getAllCertifications();
  const nextOrder = existing.length === 0 ? 1 : Math.max(...existing.map((c) => c.order)) + 1;
  const ref = await addDoc(collection(requireDb(), COLLECTION), { ...input, order: nextOrder });
  const snap = await getDoc(ref);
  return { id: snap.id, ...(snap.data() as CertificationDoc) };
}

export async function updateCertification(id: string, patch: Partial<CertificationDoc>): Promise<void> {
  await updateDoc(doc(requireDb(), COLLECTION, id), patch);
}

export async function deleteCertification(id: string): Promise<void> {
  await deleteDoc(doc(requireDb(), COLLECTION, id));
}

/** Swaps this certification's `order` with its neighbor in `direction`, the admin list's reorder control. */
export async function moveCertification(id: string, direction: "up" | "down"): Promise<void> {
  const db = requireDb();
  const all = await getAllCertifications();
  const index = all.findIndex((c) => c.id === id);
  if (index === -1) return;
  const neighborIndex = direction === "up" ? index - 1 : index + 1;
  if (neighborIndex < 0 || neighborIndex >= all.length) return;

  const current = all[index];
  const neighbor = all[neighborIndex];

  await runTransaction(db, async (tx) => {
    tx.update(doc(db, COLLECTION, current.id), { order: neighbor.order });
    tx.update(doc(db, COLLECTION, neighbor.id), { order: current.order });
  });
}
