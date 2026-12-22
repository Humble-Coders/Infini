import "server-only";

import { NextRequest } from "next/server";

/**
 * Validates that an incoming state-changing request (POST, PUT, PATCH, DELETE)
 * originates from the application's own host and is not a cross-site forgery attack.
 */
export function isAllowedOrigin(request: NextRequest | Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) {
    const secFetchSite = request.headers.get("sec-fetch-site");
    if (secFetchSite && secFetchSite === "cross-site") {
      return false;
    }
    return true;
  }
  // Behind Firebase App Hosting, `host` is the internal server and the address the
  // visitor used arrives as `x-forwarded-host`. Another site can't forge either:
  // browsers don't let a cross-site form or script set these headers.
  const ownHosts = [request.headers.get("host"), request.headers.get("x-forwarded-host")?.split(",")[0].trim()];
  try {
    return ownHosts.includes(new URL(origin).host);
  } catch {
    return false;
  }
}
