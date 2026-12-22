/**
 * Content-Security-Policy, built in one place for middleware.ts (pages) and
 * next.config.ts (everything that isn't a page).
 *
 * Pages get a fresh nonce per request: Next.js reads it from the request's own
 * CSP header and stamps it on every script tag it emits, so no page needs
 * 'unsafe-inline'. Outside scripts are limited to the exact Google paths used.
 *
 * 'strict-dynamic' is left out on purpose: it makes browsers ignore 'self', and
 * Next.js emits preload tags for lazy chunks without a nonce, which then fail.
 *
 * Never add an inline <script> without a nonce: it will be blocked. JSON-LD is
 * data, not script, and is unaffected.
 */
export function contentSecurityPolicy({ nonce, isDev }: { nonce?: string; isDev: boolean }): string {
  return [
    "default-src 'self'",
    [
      "script-src 'self'",
      ...(nonce ? [`'nonce-${nonce}'`] : []),
      // reCAPTCHA on the contact form, loaded on submit, and Google Analytics after consent.
      "https://www.google.com/recaptcha/ https://www.gstatic.com/recaptcha/ https://www.googletagmanager.com/gtag/js",
      // React's dev-only debugging needs eval; production never does.
      ...(isDev ? ["'unsafe-eval'"] : []),
    ].join(" "),
    "style-src 'self' 'unsafe-inline'",
    `img-src 'self' data: blob: https://firebasestorage.googleapis.com https://*.firebasestorage.app https://images.unsplash.com https://media.licdn.com https://*.google-analytics.com https://www.googletagmanager.com${isDev ? " http://127.0.0.1:9199 http://localhost:9199" : ""}`,
    "font-src 'self' data:",
    "media-src 'self'",
    `connect-src 'self' https://*.googleapis.com https://*.firebaseio.com https://*.google-analytics.com https://*.analytics.google.com https://www.googletagmanager.com https://www.google.com${isDev ? " ws: http://127.0.0.1:8080 http://localhost:8080" : ""}`,
    "frame-src https://maps.google.com https://www.google.com",
    "worker-src 'self' blob:",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'self'",
    ...(isDev ? [] : ["upgrade-insecure-requests"]),
  ].join("; ");
}
