import type { Metadata } from "next";
import { getPage, getSection, getContentBlocks } from "@/lib/data/pages";
import { getPublishedIndustries } from "@/lib/data/industries";
import { DeburringPageContent } from "@/components/sections/capability/DeburringPageContent";
import type { ComparisonCopy, EdgeHoningCopy, GalleryCopy, PageHeroCopy, StatTripletCopy } from "@/lib/types";
import { canonicalUrl, ogTitle, pageTitle, siteUrl } from "@/lib/seo";
import { shareCard } from "@/lib/shareCard";
import { JsonLd, breadcrumbJsonLd, serviceJsonLd } from "@/components/seo/JsonLd";

const RELATED_SLUGS = ["cutting-tools", "forge-stamping-die", "gears-transmission"];

const FALLBACK: Metadata = {
  title: "Deburring & Polishing vs. MMP Technology",
  description:
    "How traditional deburring and polishing compare to MMP surface treatment, less material removal, more consistent results, preserved part geometry.",
  alternates: { canonical: canonicalUrl("/deburring-polishing") },
};

export async function generateMetadata(): Promise<Metadata> {
  const page = await getPage("deburring-polishing");
  if (!page) return FALLBACK;
  return {
    title: pageTitle(page.seo.title),
    description: page.seo.description,
    alternates: { canonical: canonicalUrl("/deburring-polishing", page.seo.canonical) },
    openGraph: await shareCard({ title: ogTitle(page.seo.title), description: page.seo.description, path: "/deburring-polishing" }),
  };
}

const HERO_FALLBACK: PageHeroCopy = {
  eyebrow: "Deburring and polishing",
  heading: "Finishing that filters, instead of abrading.",
  body: "Where conventional deburring and polishing reach their limit, and where MMP is the wrong answer too.",
};

export default async function DeburringPolishingPage() {
  const [page, homePage, industries] = await Promise.all([
    getPage("deburring-polishing"),
    getPage("home"),
    getPublishedIndustries(),
  ]);
  const relatedIndustries = industries.filter((industry) => RELATED_SLUGS.includes(industry.slug));

  return (
    <>
      <JsonLd
        data={breadcrumbJsonLd(siteUrl(), [
          { name: "Home", path: "/" },
          { name: "Capabilities", path: "/capabilities" },
          { name: "Deburring & Polishing", path: "/deburring-polishing" },
        ])}
      />
      <JsonLd
        data={serviceJsonLd({
          origin: siteUrl(),
          path: "/deburring-polishing",
          name: "Precision Deburring & Polishing via MMP",
          description:
            "Selective micro-deburring and surface finishing without edge rounding or altering engineered part geometry.",
          serviceType: "Precision Deburring & Micro-Finishing",
        })}
      />
      <DeburringPageContent
        hero={getSection<PageHeroCopy>(page, "hero") ?? HERO_FALLBACK}
        blocks={getContentBlocks(page)}
        industries={relatedIndustries}
        gallery={getSection<GalleryCopy>(homePage, "gallery")}
        comparison={getSection<ComparisonCopy>(page, "comparison") ?? undefined}
        stats={getSection<StatTripletCopy>(page, "stats") ?? undefined}
        edgeHoning={getSection<EdgeHoningCopy>(page, "edgeHoning") ?? undefined}
      />
    </>
  );
}
