import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getIndustryBySlug, getPublishedIndustries } from "@/lib/data/industries";
import { IndustryPageContent } from "@/components/sections/industry/IndustryPageContent";
import { getCaseStudiesByIndustry } from "@/lib/data/caseStudies";
import { getCertificationsByIds } from "@/lib/data/certifications";
import { JsonLd, breadcrumbJsonLd, serviceJsonLd } from "@/components/seo/JsonLd";
import { ogTitle, pageTitle, canonicalUrl, siteUrl } from "@/lib/seo";
import { shareCard } from "@/lib/shareCard";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const industry = await getIndustryBySlug(slug);
  if (!industry) return {};

  return {
    title: pageTitle(industry.seo.title),
    description: industry.seo.description,
    alternates: { canonical: canonicalUrl(`/industries/${slug}`, industry.seo.canonical) },
    ...(industry.seo.noindex ? { robots: { index: false, follow: true } } : {}),
    openGraph: await shareCard({
      title: ogTitle(industry.seo.title),
      description: industry.seo.description,
      path: `/industries/${slug}`,
      image: industry.seo.ogImage,
    }),
  };
}

export default async function IndustryDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const industry = await getIndustryBySlug(slug);
  if (!industry) notFound();

  const [caseStudies, certifications, allIndustries] = await Promise.all([
    getCaseStudiesByIndustry(industry.id).catch(() => null),
    getCertificationsByIds(industry.relatedCertIds).catch(() => []),
    getPublishedIndustries(),
  ]);

  return (
    <>
      <JsonLd
        data={breadcrumbJsonLd(siteUrl(), [
          { name: "Home", path: "/" },
          { name: "Industries", path: "/industries" },
          { name: industry.name, path: `/industries/${industry.slug}` },
        ])}
      />
      <JsonLd
        data={serviceJsonLd({
          origin: siteUrl(),
          path: `/industries/${industry.slug}`,
          name: `${industry.name} Precision Surface Finishing`,
          description: industry.seo.description,
          serviceType: `MMP Surface Finishing for ${industry.name}`,
          image: industry.hero.image,
        })}
      />
      <IndustryPageContent
        industry={industry}
        certifications={certifications}
        caseStudies={caseStudies}
        siblings={allIndustries.filter((sibling) => sibling.slug !== industry.slug)}
      />
    </>
  );
}
