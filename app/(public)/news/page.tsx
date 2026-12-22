import type { Metadata } from "next";
import { NewsIndex, NEWS_COPY } from "@/components/news/NewsIndex";
import { canonicalUrl } from "@/lib/seo";
import { shareCard } from "@/lib/shareCard";

export async function generateMetadata(): Promise<Metadata> {
  return {
    title: "News",
    description: NEWS_COPY.body,
    openGraph: await shareCard({ title: "News | INFINI", description: NEWS_COPY.body, path: "/news" }),
    alternates: { canonical: canonicalUrl("/news") },
  };
}

export default function NewsIndexPage() {
  return <NewsIndex pageNumber={1} />;
}
