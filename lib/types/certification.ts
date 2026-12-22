import type { FirestoreTimestamp } from "./common";

/** `certifications` collection, certificates as real, downloadable content. */
export interface CertificationDoc {
  name: string;
  logoUrl: string;
  certificateNumber: string;
  issuedDate: FirestoreTimestamp;
  validUntil: FirestoreTimestamp;
  description: string;
  fileUrl: string;
  order: number;
  published: boolean;
  /**
   * Set on read, never stored: the number is still a stand-in, so the site
   * shows only the name and description until an admin enters the real details.
   */
  detailsPending?: boolean;
}

/** A certificate as the admin screen edits it. Dates are "YYYY-MM-DD"; no `validUntil` means it doesn't expire. */
export interface CertificateInput {
  id?: string;
  name: string;
  certificateNumber: string;
  description: string;
  issuedDate: string;
  validUntil: string;
  fileUrl: string;
  published: boolean;
}

export type StoredCertificate = Required<CertificateInput> & { detailsPending: boolean };
