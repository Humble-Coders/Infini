import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LegalPage } from "@/components/sections/legal/LegalPage";
import { getLegalPage } from "@/lib/data/legal";
import { canonicalUrl, ogTitle, pageTitle, siteUrl } from "@/lib/seo";
import { shareCard } from "@/lib/shareCard";
import { JsonLd, breadcrumbJsonLd } from "@/components/seo/JsonLd";

const FALLBACK_TITLE = "Terms of Use";
const FALLBACK_DESCRIPTION = "The terms that apply when you use the INFINI website.";

export async function generateMetadata(): Promise<Metadata> {
  const page = await getLegalPage("terms").catch(() => null);
  const title = page?.title ?? FALLBACK_TITLE;
  const description = page?.description || FALLBACK_DESCRIPTION;
  return {
    title: pageTitle(title),
    description,
    alternates: { canonical: canonicalUrl("/terms") },
    openGraph: await shareCard({ title: ogTitle(title), description, path: "/terms" }),
  };
}

/** Text is edited in the admin dashboard (Legal pages); 404 until it exists. */
export default async function TermsofUsePage() {
  const page = await getLegalPage("terms").catch(() => null);
  if (!page) notFound();
  return (
    <>
      <JsonLd
        data={breadcrumbJsonLd(siteUrl(), [
          { name: "Home", path: "/" },
          { name: "Terms of Use", path: "/terms" },
        ])}
      />
      <LegalPage page={page} />
    </>
  );
}
