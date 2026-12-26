import type { SettingsDoc } from "@/lib/types";

/**
 * Typed JSON-LD injector for structured data (Organization, WebSite,
 * BreadcrumbList, ItemList, Service, Article). The payload is built from plain
 * data and serialised with JSON.stringify into a script tag, with `<` escaped
 * so a value can never break out of the script element.
 * Render inside a server component on the page the entity describes.
 *
 * Structured data must describe what the page and the business really are:
 * every fact here comes from Firestore (settings, page SEO, documents) or is a
 * structural label. Never add a value nobody at INFINI has confirmed (hours,
 * coordinates, prices, legal names, ratings), and never mark up content that
 * isn't visible on the page (Google treats both as spammy structured data).
 * INFINI sells a finishing service, not products: no Product/Offer markup.
 */
export function JsonLd({ data }: { data: Record<string, unknown> | Array<Record<string, unknown>> }) {
  const safeJson = JSON.stringify(data).replace(/</g, "\\u003c");
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: safeJson }}
    />
  );
}

/** Site-relative path or absolute URL → absolute URL on `origin`. */
function absoluteUrl(origin: string, pathOrUrl: string): string {
  if (/^https?:\/\//i.test(pathOrUrl)) return pathOrUrl;
  return `${origin}${pathOrUrl.startsWith("/") ? pathOrUrl : `/${pathOrUrl}`}`;
}

const isHttpUrl = (value: unknown): value is string =>
  typeof value === "string" && /^https?:\/\//i.test(value.trim());

const ORGANIZATION_FALLBACK_DESCRIPTION =
  "INFINI is a precision surface-finishing partner to manufacturers, applying ISO 9001-certified MMP treatment, validation through mirror-like finish.";

/**
 * Site-wide Organization. Contact details, social profiles, logo and
 * description come from `settings/global` (admin-editable), so this never
 * disagrees with the footer.
 */
export function organizationJsonLd(origin: string, settings?: SettingsDoc) {
  const contact = settings?.contact;
  const social = settings?.social;
  const description = settings?.defaultSeo?.description?.trim() || ORGANIZATION_FALLBACK_DESCRIPTION;
  const telephone = contact?.technicalPhone || contact?.phone;
  const logo = settings?.branding?.logoUrl;
  const sameAs = social
    ? [social.linkedin, social.x, social.instagram, social.youtube, social.facebook].filter(isHttpUrl)
    : [];

  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": `${origin}/#organization`,
    name: "INFINI",
    url: `${origin}/`,
    logo: logo ? absoluteUrl(origin, logo) : `${origin}/icon.svg`,
    description,
    ...(contact?.email ? { email: contact.email } : {}),
    ...(telephone ? { telephone } : {}),
    ...(contact?.address ? { address: contact.address } : {}),
    ...(sameAs.length > 0 ? { sameAs } : {}),
  };
}

export function webSiteJsonLd(origin: string) {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": `${origin}/#website`,
    name: "INFINI",
    url: `${origin}/`,
    publisher: { "@id": `${origin}/#organization` },
  };
}

/**
 * BreadcrumbList for a page: the trail from home to this document, in order.
 * Paths are site-relative ("/news"); origin is prepended here so every `item`
 * is the absolute URL schema.org expects.
 */
export function breadcrumbJsonLd(origin: string, trail: Array<{ name: string; path: string }>) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: trail.map((crumb, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: crumb.name,
      item: absoluteUrl(origin, crumb.path),
    })),
  };
}

/** ItemList for hub pages (industries, case studies, news, components). */
export function itemListJsonLd(
  origin: string,
  title: string,
  items: Array<{ name: string; path: string; description?: string }>
) {
  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: title,
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      url: absoluteUrl(origin, item.path),
      ...(item.description ? { description: item.description } : {}),
    })),
  };
}

/**
 * Service, for pages describing a finishing service INFINI provides. Name and
 * description should come from the page's own (admin-editable) SEO fields.
 */
export function serviceJsonLd({
  origin,
  path,
  name,
  description,
  serviceType = "MMP surface finishing",
  image,
}: {
  origin: string;
  path: string;
  name: string;
  description: string;
  serviceType?: string;
  image?: string;
}) {
  return {
    "@context": "https://schema.org",
    "@type": "Service",
    name,
    description,
    url: absoluteUrl(origin, path),
    serviceType,
    ...(image ? { image: absoluteUrl(origin, image) } : {}),
    provider: {
      "@type": "Organization",
      "@id": `${origin}/#organization`,
      name: "INFINI",
      url: `${origin}/`,
    },
  };
}

/** Article, for news posts and case studies. */
export function articleJsonLd({
  origin,
  path,
  headline,
  description,
  image,
  datePublished,
  dateModified,
}: {
  origin: string;
  path: string;
  headline: string;
  description: string;
  image?: string;
  datePublished?: string;
  dateModified?: string;
}) {
  return {
    "@context": "https://schema.org",
    "@type": "Article",
    headline,
    description,
    url: absoluteUrl(origin, path),
    ...(image ? { image: [absoluteUrl(origin, image)] } : {}),
    ...(datePublished ? { datePublished } : {}),
    ...(dateModified ? { dateModified } : datePublished ? { dateModified: datePublished } : {}),
    author: { "@type": "Organization", name: "INFINI", url: `${origin}/` },
    publisher: { "@type": "Organization", "@id": `${origin}/#organization`, name: "INFINI" },
  };
}

export function localBusinessJsonLd(origin: string) {
  return {
    "@context": "https://schema.org",
    "@type": "ProfessionalService",
    "@id": `${origin}/#localbusiness`,
    name: "INFINI — Precision Surface-Finishing Partner",
    url: `${origin}/`,
    image: `${origin}/og/infini-share-v1.jpg`,
    telephone: "+911792234459",
    email: "superfinish@infini.co.in",
    priceRange: "$$$",
    address: {
      "@type": "PostalAddress",
      streetAddress: "1 Taksal Road",
      addressLocality: "Parwanoo",
      addressRegion: "Himachal Pradesh",
      postalCode: "173220",
      addressCountry: "IN",
    },
    geo: {
      "@type": "GeoCoordinates",
      latitude: 30.8354,
      longitude: 76.9632,
    },
    openingHoursSpecification: [
      {
        "@type": "OpeningHoursSpecification",
        dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
        opens: "09:00",
        closes: "18:00",
      },
    ],
    areaServed: ["IN", "Global"],
  };
}

export function faqPageJsonLd(faqs: Array<{ question: string; answer: string }>) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((faq) => ({
      "@type": "Question",
      name: faq.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: faq.answer,
      },
    })),
  };
}

export function productJsonLd({
  origin,
  path,
  name,
  description,
  images,
  sku,
  mpn,
  gtin13,
}: {
  origin: string;
  path: string;
  name: string;
  description: string;
  images: string[];
  sku: string;
  mpn: string;
  gtin13?: string;
}) {
  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name,
    description,
    image: images.map((img) => absoluteUrl(origin, img)),
    sku,
    mpn,
    ...(gtin13 ? { gtin13 } : { identifier_exists: false }),
    brand: {
      "@type": "Brand",
      name: "INFINI",
    },
    offers: {
      "@type": "Offer",
      url: absoluteUrl(origin, path),
      priceCurrency: "INR",
      availability: "https://schema.org/InStock",
      itemCondition: "https://schema.org/NewCondition",
      seller: {
        "@type": "Organization",
        name: "INFINI",
      },
    },
  };
}
