/** The stand-in numbers the site was seeded with (backend/scripts/content.ts). */
const PLACEHOLDER_NUMBERS = new Set(["Q-000001", "M-000002", "E-000003", "H-000004", "UDYAM-HP-00-0000000"]);

export function hasPlaceholderNumber(certificateNumber: string | undefined): boolean {
  return PLACEHOLDER_NUMBERS.has((certificateNumber ?? "").trim().toUpperCase());
}

/** Firestore needs a date to sort and filter on, so "doesn't expire" is stored as this one. */
export const NO_EXPIRY_DATE = "2099-12-31";

export function neverExpires(validUntil: { toDate(): Date }): boolean {
  return validUntil.toDate().getUTCFullYear() >= 2099;
}
