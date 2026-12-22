/**
 * Whether an address is one of our own uploads (/api/admin/uploads) or a file in
 * public/. Admin forms send addresses back as text, and these end up in links
 * and image tags, so anything else is refused.
 */
export function isUploadedFileUrl(value: string): boolean {
  if (/^\/(?![/\\])[\w\-./%]*$/.test(value)) return !value.includes("..");
  const bucket = process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET;
  return Boolean(bucket) && value.startsWith(`https://firebasestorage.googleapis.com/v0/b/${bucket}/o/`);
}
