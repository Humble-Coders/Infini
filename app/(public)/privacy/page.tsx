import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LegalPage } from "@/components/sections/legal/LegalPage";
import { getLegalPage } from "@/lib/data/legal";
import { canonicalUrl, ogTitle, pageTitle } from "@/lib/seo";
import { shareCard } from "@/lib/shareCard";

const FALLBACK_TITLE = "Privacy Policy";
const FALLBACK_DESCRIPTION = "How INFINI collects, uses and protects the information you share through this website.";

export async function generateMetadata(): Promise<Metadata> {
  const page = await getLegalPage("privacy");
  const title = page?.title ?? FALLBACK_TITLE;
  const description = page?.description || FALLBACK_DESCRIPTION;
  return {
    title: pageTitle(title),
    description,
    alternates: { canonical: canonicalUrl("/privacy") },
    openGraph: await shareCard({ title: ogTitle(title), description, path: "/privacy" }),
  };
}

/** Text is edited in the admin dashboard (Legal pages); 404 until it exists. */
export default async function PrivacyPolicyPage() {
  const page = await getLegalPage("privacy");
  if (!page) notFound();
  return <LegalPage page={page} />;
}
