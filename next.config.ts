import type { NextConfig } from "next";
import path from "path";
import { contentSecurityPolicy } from "./lib/security/csp";

// Staging must never be indexable. Resolved once at build time (not per
// request like the middleware this replaces) since NEXT_PUBLIC_SITE_ENV is
// fixed per deployment. Only ever "production" on the T26 production deploy.
const isProduction = process.env.NEXT_PUBLIC_SITE_ENV === "production";

const nextConfig: NextConfig = {
  outputFileTracingRoot: path.resolve(__dirname),
  // Hosts run a packaged copy holding only the files Next.js finds in use. It
  // misses the entry file newer Node versions pick for lru-cache, which
  // firebase-admin 14 needs, and without it nothing can reach the database.
  outputFileTracingIncludes: {
    // One level deep on purpose: a "**" search of node_modules runs the build out of memory.
    "/**": ["./node_modules/lru-cache/dist/esm/node/*", "./node_modules/*/node_modules/lru-cache/dist/esm/node/*"],
  },
  images: {
    // Firebase App Hosting turns image compression off unless this is set, which
    // sent visitors the full-size originals: 5 MB of pictures on the home page
    // instead of 1 MB. Link previews resize through the same route (lib/shareCard.ts).
    unoptimized: false,
    // WebP only: AVIF is a little smaller but several times slower to encode,
    // and on a serverless host with a cold optimizer cache that encode sits in
    // front of the first visitor's images (worst on phones, which ask for more
    // distinct widths). Week-long cache so repeat visits never re-pay it.
    formats: ["image/webp"],
    minimumCacheTTL: 604800,
    // getDownloadURL() from Firebase Storage always resolves to this host,
    // regardless of the project's bucket-naming style, needed so
    // next/image (T8 media library, MediaPicker) can serve uploaded assets.
    remotePatterns: [
      { protocol: "https", hostname: "firebasestorage.googleapis.com" },
      // Newer SDKs hand back download URLs on the bucket's own domain.
      { protocol: "https", hostname: "*.firebasestorage.app" },
      // TEMP DEMO, topical industry photos (see DEMO_HERO_IMAGES in
      // lib/data/industries.ts). Delete with that map once real
      // photography is supplied.
      { protocol: "https", hostname: "images.unsplash.com" },
      // Cover images pulled in by the admin's LinkedIn case-study import.
      { protocol: "https", hostname: "media.licdn.com" },
    ],
  },
  // Legacy WordPress URL map, docs/PRD.md §7 (launch-blocking), plus
  // backward-compatibility aliases for quote, services, and product taxonomy. Permanent
  // (301/308) so ranking signal transfers. /technology, /validation,
  // /deburring-polishing, /mirror-like-finish and /contact keep their exact
  // slugs and need no entry; their old trailing-slash forms ("/technology/")
  // are normalised by Next's built-in trailing-slash redirect, which also runs
  // before these, so "/aero/" lands via "/aero".
  async redirects() {
    const legacyRedirects: Array<[string, string]> = [
      ["/aero", "/industries/aerospace"],
      ["/forge-stamping-die", "/industries/forge-stamping-die"],
      ["/additive-fabrication", "/industries/additive-manufacturing"],
      ["/medical", "/industries/medical-implants"],
      ["/plastic-injection-molds", "/industries/plastic-injection-molds"],
      ["/cutting-tools", "/industries/cutting-tools"],
      ["/transmissions", "/industries/gears-transmission"],
      // WordPress's own alias for the front page; old links and bookmarks still use it.
      ["/home", "/"],
      // The cookie policy's old link target.
      ["/privacy-policy", "/privacy"],
      // Common lead-gen and RFQ aliases
      ["/quote", "/contact"],
      ["/rfq", "/contact"],
      ["/request-quote", "/contact"],
      // Legacy services & process aliases
      ["/services", "/capabilities"],
      ["/services/surface-finishing", "/technology"],
      ["/services/mmp", "/technology"],
      ["/services/polishing", "/deburring-polishing"],
      ["/services/mirror-finish", "/mirror-like-finish"],
      ["/services/validation", "/validation"],
      // Legacy catalog / product architecture redirects
      ["/products", "/components"],
      ["/product", "/components"],
      ["/product/:slug*", "/components/:slug*"],
      ["/about", "/company"],
      ["/about-us", "/company"],
      ["/quality", "/certifications"],
      ["/news-and-events", "/news"],
      ["/blog", "/news"],
      ["/blog/:slug*", "/news/:slug*"],
      ["/case-study", "/case-studies"],
      ["/case-study/:slug*", "/case-studies/:slug*"],
    ];
    return legacyRedirects.map(([source, destination]) => ({ source, destination, permanent: true }));
  },
  async rewrites() {
    return [
      {
        source: "/security.txt",
        destination: "/.well-known/security.txt",
      },
    ];
  },
  async headers() {
    const securityHeaders = [
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "X-Frame-Options", value: "SAMEORIGIN" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
      { key: "Cross-Origin-Resource-Policy", value: "same-origin" },
      {
        key: "Permissions-Policy",
        value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()",
      },
      { key: "X-DNS-Prefetch-Control", value: "on" },
      // Production-only: App Hosting already terminates TLS, so HSTS just
      // pins the browser to it. Never on staging, where preview URLs vary.
      ...(isProduction
        ? [{ key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" }]
        : []),
    ];

    const globalSecurity = { source: "/:path*", headers: securityHeaders };
    const staticCacheHeaders = [
      {
        source: "/_next/static/:path*",
        headers: [{ key: "Cache-Control", value: "public, max-age=2592000, immutable" }],
      },
      {
        source: "/images/:path*",
        headers: [{ key: "Cache-Control", value: "public, max-age=2592000, immutable" }],
      },
      {
        source: "/:file(apple-icon\\.png|icon\\.svg|manifest\\.webmanifest|favicon\\.ico)",
        headers: [{ key: "Cache-Control", value: "public, max-age=2592000, immutable" }],
      },
      {
        source: "/.well-known/security.txt",
        headers: [
          { key: "Content-Type", value: "text/plain; charset=utf-8" },
          { key: "Cache-Control", value: "public, max-age=604800, stale-while-revalidate=86400" },
        ],
      },
    ];

    // Pages get their Content-Security-Policy, with a per-request nonce, from
    // middleware.ts. These are the routes that middleware skips: API responses
    // and files. They run no inline scripts, so they need no nonce.
    const filePolicy = contentSecurityPolicy({ isDev: process.env.NODE_ENV !== "production" });
    const fileSecurity = ["/api/:path*", "/_next/:path*", "/:file(.*\\.[a-zA-Z0-9]+)"].map((source) => ({
      source,
      headers: [{ key: "Content-Security-Policy", value: filePolicy }],
    }));

    // The link preview image is meant to be shown by other sites and apps.
    const shareImage = {
      source: "/og/:path*",
      headers: [{ key: "Cross-Origin-Resource-Policy", value: "cross-origin" }],
    };

    if (isProduction) return [globalSecurity, ...staticCacheHeaders, ...fileSecurity, shareImage];
    return [
      globalSecurity,
      ...staticCacheHeaders,
      ...fileSecurity,
      shareImage,
      {
        source: "/:path*",
        headers: [{ key: "X-Robots-Tag", value: "noindex" }],
      },
    ];
  },
  productionBrowserSourceMaps: false,
  poweredByHeader: false,
  compiler: {
    removeConsole: isProduction ? { exclude: ["error", "warn"] } : false,
  },
  // Trim the client bundle: barrel imports from icons and motion engines resolve to
  // just the modules actually used.
  experimental: {
    optimizePackageImports: [
      "framer-motion",
      "lucide-react",
      "sonner",
    ],
  },
};

export default nextConfig;
