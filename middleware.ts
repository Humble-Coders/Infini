import { NextRequest, NextResponse } from "next/server";
import { SESSION_COOKIE } from "@/lib/auth/constants";
import { contentSecurityPolicy } from "@/lib/security/csp";

/** Admin routes that must be reachable without a session. */
const OPEN_ADMIN_ROUTE = /^\/admin\/(sign-in|not-authorized)(\/|$)/;

/**
 * Runs in front of every page, for two jobs.
 *
 * 1. Content-Security-Policy with a per-request nonce (lib/security/csp.ts).
 *    It goes on the request, where Next.js picks the nonce up for its own
 *    scripts, and on the response, where the browser enforces it.
 *
 * 2. An edge-runtime UX layer for /admin: redirects to sign-in when the session
 *    cookie is simply absent, so an unauthenticated visit never renders
 *    anything. This does NOT cryptographically verify the cookie,
 *    `firebase-admin` needs Node APIs the Edge runtime doesn't have. The real
 *    verification (and role check) happens in app/admin/layout.tsx via
 *    verifySession(), and the final backstop is Firestore security rules,
 *    which read the same signed custom claim independently of both.
 */
export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (/^\/admin(\/|$)/.test(pathname) && !OPEN_ADMIN_ROUTE.test(pathname) && !request.cookies.has(SESSION_COOKIE)) {
    return NextResponse.redirect(new URL("/admin/sign-in", request.url));
  }

  const nonce = btoa(crypto.randomUUID());
  const policy = contentSecurityPolicy({ nonce, isDev: process.env.NODE_ENV !== "production" });

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("Content-Security-Policy", policy);

  const response = NextResponse.next({ request: { headers: requestHeaders } });
  response.headers.set("Content-Security-Policy", policy);
  return response;
}

export const config = {
  // Pages only: API routes, Next's own assets and files in public/ get their
  // (nonce-free) policy from next.config.ts instead.
  matcher: ["/((?!api/|_next/|.*\\.[a-zA-Z0-9]+$).*)"],
};
