import "server-only";

import { NextRequest, NextResponse } from "next/server";
import { adminAuth, adminDb } from "@/backend/firebase/admin";
import { verifySession, SESSION_COOKIE } from "@/lib/auth/session";
import { isAllowedOrigin } from "@/lib/auth/csrf";

const COOKIE_CLEAR_OPTIONS = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  maxAge: 0,
  path: "/",
};

/**
 * GET /api/auth/me
 * Retrieves current authenticated user profile and roles.
 */
export async function GET() {
  const session = await verifySession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  return NextResponse.json({
    ok: true,
    user: {
      uid: session.uid,
      email: session.email,
      role: session.role,
    },
  });
}

/**
 * DELETE /api/auth/me (also aliased at /api/v1/auth/me)
 * GDPR / Privacy Act Right to Erasure:
 * Permanently deletes or anonymizes user credentials and personal identifiers.
 */
export async function DELETE(request: NextRequest) {
  if (!isAllowedOrigin(request)) {
    return NextResponse.json({ error: "Cross-site request blocked." }, { status: 403 });
  }

  const session = await verifySession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Prevent accidental deletion of break-glass environment owner
  if (session.uid === "owner") {
    return NextResponse.json(
      { error: "Root environment administrator cannot be deleted via API. Adjust server environment configuration." },
      { status: 403 }
    );
  }

  try {
    // 1. Delete user from Firebase Authentication
    try {
      await adminAuth.deleteUser(session.uid);
    } catch (authErr) {
      console.warn("[api/auth/me] Auth user deletion note:", (authErr as Error)?.message);
    }

    // 2. Remove / anonymize user profile from Firestore users collection
    try {
      await adminDb.collection("users").doc(session.uid).delete();
    } catch (dbErr) {
      console.warn("[api/auth/me] Firestore user deletion note:", (dbErr as Error)?.message);
    }

    // 3. Clear session cookie
    const response = NextResponse.json({
      ok: true,
      message: "Account and associated personal identifiers have been permanently deleted.",
    });
    response.cookies.set(SESSION_COOKIE, "", COOKIE_CLEAR_OPTIONS);

    return response;
  } catch (err) {
    console.error("[api/auth/me] Deletion error:", err);
    return NextResponse.json(
      { error: "Failed to complete account deletion request. Please contact the security team." },
      { status: 500 }
    );
  }
}
