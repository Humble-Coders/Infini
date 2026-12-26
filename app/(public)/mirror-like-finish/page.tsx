import type { Metadata } from "next";
import { getPage, getSection, getContentBlocks } from "@/lib/data/pages";
import { getPublishedIndustries } from "@/lib/data/industries";
import { MirrorFinishPageContent } from "@/components/sections/capability/MirrorFinishPageContent";
import type { GalleryCopy, PageHeroCopy, SpecTableCopy, StatTripletCopy } from "@/lib/types";
import { canonicalUrl, ogTitle, pageTitle, siteUrl } from "@/lib/seo";
import { shareCard } from "@/lib/shareCard";
import { JsonLd, breadcrumbJsonLd, serviceJsonLd } from "@/components/seo/JsonLd";

const RELATED_SLUGS = ["medical-implants", "plastic-injection-molds"];

const FALLBACK: Metadata = {
  title: "Mirror-Like Finish: MMP Surface Treatment",
  description:
    "How INFINI achieves a true mirror-like finish through MMP surface treatment, total roughness elimination with minimal material removal.",
  alternates: { canonical: canonicalUrl("/mirror-like-finish") },
};

export async function generateMetadata(): Promise<Metadata> {
  const page = await getPage("mirror-like-finish");
  if (!page) return FALLBACK;
  return {
    title: pageTitle(page.seo.title),
    description: page.seo.description,
    alternates: { canonical: canonicalUrl("/mirror-like-finish", page.seo.canonical) },
    openGraph: await shareCard({ title: ogTitle(page.seo.title), description: page.seo.description, path: "/mirror-like-finish" }),
  };
}

const HERO_FALLBACK: PageHeroCopy = {
  eyebrow: "Mirror-like finish",
  heading: "A mirror finish is a number, not an adjective.",
  body: "The roughness bands INFINI works to, in the units you already have on the drawing.",
};

export default async function MirrorLikeFinishPage() {
  const [page, homePage, industries] = await Promise.all([
    getPage("mirror-like-finish"),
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
          { name: "Mirror-Like Finish", path: "/mirror-like-finish" },
        ])}
      />
      <JsonLd
        data={serviceJsonLd({
          origin: siteUrl(),
          path: "/mirror-like-finish",
          name: "Optical Mirror-Like Surface Finishing via MMP",
          description:
            "Controlled surface finishing achieving true mirror-like brilliance and ultra-low friction (down to 0.01 µm Ra) with minimal material removal.",
          serviceType: "Mirror-Like Surface Finishing",
        })}
      />
      <MirrorFinishPageContent
        hero={getSection<PageHeroCopy>(page, "hero") ?? HERO_FALLBACK}
        blocks={getContentBlocks(page)}
        industries={relatedIndustries}
        gallery={getSection<GalleryCopy>(homePage, "gallery")}
        spec={getSection<SpecTableCopy>(page, "specTable") ?? undefined}
        stats={getSection<StatTripletCopy>(page, "stats") ?? undefined}
      />
    </>
  );
}
