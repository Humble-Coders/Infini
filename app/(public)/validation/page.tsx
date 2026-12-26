import type { Metadata } from "next";
import { getPage, getSection, getContentBlocks } from "@/lib/data/pages";
import { getPublishedIndustries } from "@/lib/data/industries";
import { ValidationPageContent } from "@/components/sections/capability/ValidationPageContent";
import type { PageHeroCopy, SpecTableCopy, StageSequenceCopy, StatTripletCopy } from "@/lib/types";
import { canonicalUrl, ogTitle, pageTitle, siteUrl } from "@/lib/seo";
import { shareCard } from "@/lib/shareCard";
import { JsonLd, breadcrumbJsonLd, serviceJsonLd } from "@/components/seo/JsonLd";

const RELATED_SLUGS = ["medical-implants", "aerospace"];

const FALLBACK: Metadata = {
  title: "Validation Process: How INFINI Verifies Surface Finishing Results",
  description:
    "INFINI's three-stage validation process for MMP surface treatment: technical, industrial, and production validation, each measured and customer-verified.",
  alternates: { canonical: canonicalUrl("/validation") },
};

export async function generateMetadata(): Promise<Metadata> {
  const page = await getPage("validation");
  if (!page) return FALLBACK;
  return {
    title: pageTitle(page.seo.title),
    description: page.seo.description,
    alternates: { canonical: canonicalUrl("/validation", page.seo.canonical) },
    openGraph: await shareCard({ title: ogTitle(page.seo.title), description: page.seo.description, path: "/validation" }),
  };
}

const HERO_FALLBACK: PageHeroCopy = {
  eyebrow: "Validation",
  heading: "Proven on your part, before it runs in series.",
  body: "Three stages, each with a measured exit condition, so nothing goes into production on assumption.",
};

export default async function ValidationPage() {
  const [page, industries] = await Promise.all([
    getPage("validation"),
    getPublishedIndustries(),
  ]);
  const relatedIndustries = industries.filter((industry) => RELATED_SLUGS.includes(industry.slug));

  return (
    <>
      <JsonLd
        data={breadcrumbJsonLd(siteUrl(), [
          { name: "Home", path: "/" },
          { name: "Capabilities", path: "/capabilities" },
          { name: "Validation", path: "/validation" },
        ])}
      />
      <JsonLd
        data={serviceJsonLd({
          origin: siteUrl(),
          path: "/validation",
          name: "MMP Surface Finishing Validation & Traceability",
          description:
            "Three-stage validation process for MMP surface treatment: technical, industrial, and serial production validation with traceable metrology.",
          serviceType: "Surface Finishing Validation & Metrology",
        })}
      />
      <ValidationPageContent
        hero={getSection<PageHeroCopy>(page, "hero") ?? HERO_FALLBACK}
        blocks={getContentBlocks(page)}
        industries={relatedIndustries}
        stages={getSection<StageSequenceCopy>(page, "stages") ?? undefined}
        spec={getSection<SpecTableCopy>(page, "specTable") ?? undefined}
        stats={getSection<StatTripletCopy>(page, "stats") ?? undefined}
      />
    </>
  );
}
