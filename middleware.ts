import { NextRequest, NextResponse } from "next/server";
import { SESSION_COOKIE } from "@/lib/auth/constants";
import { contentSecurityPolicy } from "@/lib/security/csp";

/** Admin routes that must be reachable without a session. */
const OPEN_ADMIN_ROUTE = /^\/admin\/(sign-in|not-authorized)(\/|$)/;

/**
 * Global Edge Middleware for INFINI:
 * 1. Information Disclosure & Documentation Shielding:
 *    - Blocks /swagger, /api-docs, and /openapi in production
 * 2. Admin Authentication UX Layer (Gate unauthenticated requests to /admin/**)
 * 3. URL Architecture & Backwards-Compatible 301 Redirects:
 *    - Normalizes uppercase routes to lowercase (e.g. /Industries -> /industries)
 *    - Redirects legacy query parameters (?sku=ABC, ?id=123, ?p=123) to canonical routes
 * 4. Content-Security-Policy with a per-request nonce (lib/security/csp.ts)
 */
export function middleware(request: NextRequest) {
  const { pathname, searchParams } = request.nextUrl;

  // 1. Block Swagger / API docs probing in production
  if (
    pathname === "/swagger" ||
    pathname === "/swagger-ui" ||
    pathname.startsWith("/api-docs") ||
    pathname.startsWith("/openapi")
  ) {
    return new NextResponse("Not Found", { status: 404 });
  }

  // 2. Admin Authentication UX gate
  if (/^\/admin(\/|$)/.test(pathname) && !OPEN_ADMIN_ROUTE.test(pathname) && !request.cookies.has(SESSION_COOKIE)) {
    return NextResponse.redirect(new URL("/admin/sign-in", request.url));
  }

  // 3. Backward-Compatible Redirects for legacy SKU / ID query params
  if (pathname === "/product" || pathname.startsWith("/product/")) {
    const target = request.nextUrl.clone();
    target.pathname = "/components";
    return NextResponse.redirect(target, 301);
  }

  if (searchParams.has("sku") || searchParams.has("product_id")) {
    const target = request.nextUrl.clone();
    target.pathname = "/components";
    target.search = "";
    return NextResponse.redirect(target, 301);
  }

  if (searchParams.has("p") || searchParams.has("page_id")) {
    const target = request.nextUrl.clone();
    target.pathname = "/";
    target.search = "";
    return NextResponse.redirect(target, 301);
  }

  // 4. Enforce lowercase URLs for SEO canonical hygiene
  if (!pathname.startsWith("/admin") && /[A-Z]/.test(pathname)) {
    const target = request.nextUrl.clone();
    target.pathname = pathname.toLowerCase();
    return NextResponse.redirect(target, 301);
  }

  // 5. Nonce-based Content-Security-Policy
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
