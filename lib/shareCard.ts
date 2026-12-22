import "server-only";

import type { Metadata } from "next";
import { headers } from "next/headers";
import { getSettings } from "@/lib/data/settings";
import { SITE_NAME, siteUrl } from "@/lib/seo";

/**
 * The card WhatsApp, LinkedIn, Facebook, X, Slack and others show for a shared
 * link.
 *
 * Next.js does not merge a page's `openGraph` with the root layout's, it
 * replaces it, so a page that set only a title and description used to lose the
 * image and shared as bare text. Every page builds its `openGraph` here instead.
 */

/**
 * A static file on purpose: preview bots give up quickly, and WhatsApp drops
 * large images. Keep a replacement at 1200x630, under 300 KB, and give it a new
 * file name, because apps remember a preview image by its address.
 */
const DEFAULT_IMAGE = {
  url: "/og/infini-share-v1.jpg",
  width: 1200,
  height: 630,
  type: "image/jpeg",
  alt: "INFINI. A finish that performs. Precision surface finishing.",
};

/** Hosts next/image may resize for us; mirrors `images.remotePatterns` in next.config.ts. */
const RESIZABLE =
  /^(\/(?!\/)|https:\/\/(firebasestorage\.googleapis\.com|[^/.]+\.firebasestorage\.app|images\.unsplash\.com|media\.licdn\.com)\/)/;

/** Uploaded photos can be several megabytes, so they go through the image optimizer. */
function previewImage(src: string): string {
  return RESIZABLE.test(src) ? `/_next/image?url=${encodeURIComponent(src)}&w=1200&q=75` : src;
}

/**
 * The origin that served this request, for resolving preview images and
 * `og:url`. The canonical domain can still be on another host before launch
 * (and a Vercel link always is), so an image address on it would not load.
 * Unknown hosts fall back to the canonical origin.
 */
export async function servingOrigin(): Promise<string> {
  const incoming = await headers();
  const host = (incoming.get("x-forwarded-host") ?? incoming.get("host") ?? "").split(",")[0].trim().toLowerCase();
  if (/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host)) return `http://${host}`;

  const canonicalHost = new URL(siteUrl()).host;
  const isOurs =
    host === canonicalHost ||
    host === `www.${canonicalHost}` ||
    /^[a-z0-9.-]+\.(vercel\.app|hosted\.app)$/.test(host);
  return isOurs ? `https://${host}` : siteUrl();
}

type ShareCard = {
  title: string;
  description: string;
  /** Site path of the page, e.g. "/company". */
  path?: string;
  type?: "website" | "article";
  /** The page's own image. Falls back to the admin's default, then the brand card. */
  image?: string;
};

export async function shareCard({ title, description, path, type = "website", image }: ShareCard): Promise<Metadata["openGraph"]> {
  const { defaultSeo } = await getSettings();
  // Firestore data is untyped at runtime: a blank or missing field falls back.
  const text = (value: unknown) => (typeof value === "string" ? value.trim() : "");
  const custom = text(image) || text(defaultSeo?.ogImage);

  return {
    siteName: SITE_NAME,
    locale: "en_IN",
    type,
    title,
    description,
    ...(path ? { url: path } : {}),
    images: [custom ? { url: previewImage(custom), alt: title } : DEFAULT_IMAGE],
  };
}
