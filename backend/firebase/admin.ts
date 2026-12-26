import "server-only";

import fs from "fs";
import path from "path";
import { cert, getApps, initializeApp, applicationDefault, type App, type ServiceAccount } from "firebase-admin/app";
import { getAuth, type Auth } from "firebase-admin/auth";
import { getFirestore, type Firestore } from "firebase-admin/firestore";
import { getStorage, type Storage } from "firebase-admin/storage";

function normalizePrivateKey(raw?: string): string | undefined {
  if (!raw) return undefined;
  let key = raw.trim();
  // Strip accidental surrounding quotes from .env or Vercel paste
  if ((key.startsWith('"') && key.endsWith('"')) || (key.startsWith("'") && key.endsWith("'"))) {
    key = key.slice(1, -1);
  }
  return key.replace(/\\n/g, "\n");
}

function parseServiceAccountEnv(): ServiceAccount | null {
  const rawJson = process.env.FIREBASE_SERVICE_ACCOUNT || process.env.FIREBASE_SERVICE_ACCOUNT_KEY;
  if (!rawJson) return null;
  try {
    const parsed = JSON.parse(rawJson) as ServiceAccount & { private_key?: string };
    if (parsed.private_key) {
      parsed.private_key = normalizePrivateKey(parsed.private_key);
    }
    return parsed;
  } catch (err) {
    console.warn("[firebase/admin] Failed to parse FIREBASE_SERVICE_ACCOUNT JSON:", (err as Error)?.message);
    return null;
  }
}

function createAdminApp(): App {
  if (getApps().length) {
    return getApps()[0];
  }

  // `||`, not `??`: .env.example documents these keys with empty values, so
  // an unfilled FIREBASE_ADMIN_PROJECT_ID is "" (defined), not undefined.
  const projectId =
    process.env.FIREBASE_ADMIN_PROJECT_ID ||
    process.env.FIREBASE_PROJECT_ID ||
    process.env.GOOGLE_CLOUD_PROJECT ||
    process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID ||
    undefined;
  const clientEmail = process.env.FIREBASE_ADMIN_CLIENT_EMAIL || process.env.FIREBASE_CLIENT_EMAIL || undefined;
  const privateKey = normalizePrivateKey(process.env.FIREBASE_ADMIN_PRIVATE_KEY || process.env.FIREBASE_PRIVATE_KEY);
  const storageBucket = process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET;

  // 1. Explicit service account credentials from env
  if (projectId && clientEmail && privateKey) {
    return initializeApp({
      credential: cert({ projectId, clientEmail, privateKey }),
      storageBucket,
    });
  }

  // 2. JSON service account blob from env
  const jsonAccount = parseServiceAccountEnv();
  if (jsonAccount) {
    return initializeApp({
      credential: cert(jsonAccount),
      projectId: projectId || jsonAccount.projectId,
      storageBucket,
    });
  }

  // 3. Local/dev file fallback if present
  try {
    const saPath = path.resolve(process.cwd(), "serviceAccountKey.json");
    if (fs.existsSync(saPath)) {
      const sa = JSON.parse(fs.readFileSync(saPath, "utf8"));
      return initializeApp({
        credential: cert(sa),
        storageBucket,
      });
    }
  } catch {
    // Continue to applicationDefault
  }

  // 4. Firebase App Hosting / Cloud Run: Application Default Credentials
  return initializeApp({ credential: applicationDefault(), projectId, storageBucket });
}

const adminApp = createAdminApp();
const adminDb: Firestore = getFirestore(adminApp);
const adminAuth: Auth = getAuth(adminApp);
const adminStorage: Storage = getStorage(adminApp);

export { adminApp, adminAuth, adminDb, adminStorage };
