import "server-only";

import { Timestamp } from "firebase-admin/firestore";
import { adminDb } from "@/backend/firebase/admin";
import { hasPlaceholderNumber, NO_EXPIRY_DATE } from "@/lib/constants/placeholderCertificates";
import type { CertificateInput, StoredCertificate } from "@/lib/types";

const certificates = () => adminDb.collection("certifications");

const toDay = (value: unknown): string => {
  const date = (value as { toDate?: () => Date } | undefined)?.toDate?.();
  return date && !Number.isNaN(date.getTime()) ? date.toISOString().slice(0, 10) : "";
};

/** Every certificate, drafts and expired ones included, in display order, for the admin screen. */
export async function listStoredCertificates(): Promise<StoredCertificate[]> {
  const snapshot = await certificates().get();
  return snapshot.docs
    .map((doc) => ({ id: doc.id, data: doc.data() }))
    .sort((a, b) => (a.data.order ?? 0) - (b.data.order ?? 0))
    .map(({ id, data }) => {
      const validUntil = toDay(data.validUntil);
      return {
        id,
        name: data.name ?? "",
        certificateNumber: data.certificateNumber ?? "",
        description: data.description ?? "",
        issuedDate: toDay(data.issuedDate),
        validUntil: validUntil >= NO_EXPIRY_DATE ? "" : validUntil,
        fileUrl: data.fileUrl ?? "",
        published: data.published === true,
        detailsPending: hasPlaceholderNumber(data.certificateNumber),
      };
    });
}

/** Creates (no id) or updates a certificate. Returns its id. */
export async function saveStoredCertificate({ id, ...input }: CertificateInput): Promise<string> {
  const data = {
    name: input.name,
    certificateNumber: input.certificateNumber,
    description: input.description,
    issuedDate: Timestamp.fromDate(new Date(input.issuedDate)),
    validUntil: Timestamp.fromDate(new Date(input.validUntil || NO_EXPIRY_DATE)),
    fileUrl: input.fileUrl,
    published: input.published,
  };
  if (id) {
    // update(), not set(): an id that no longer exists is an error, not a new document.
    await certificates().doc(id).update(data);
    return id;
  }
  const last = await certificates().orderBy("order", "desc").limit(1).get();
  const order = (last.docs[0]?.data().order ?? 0) + 1;
  return (await certificates().add({ ...data, logoUrl: "", order })).id;
}

export async function deleteStoredCertificate(id: string): Promise<void> {
  await certificates().doc(id).delete();
}
