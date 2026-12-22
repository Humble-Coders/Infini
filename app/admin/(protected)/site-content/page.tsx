import type { Metadata } from "next";
import { EmptyState } from "@/components/admin/EmptyState";
import { requireRole } from "@/lib/auth/requireRole";
import { SiteContentManager } from "@/components/modules/SiteContentManager";
import { listStoredCertificates } from "@/lib/data/certificationsStorage";
import { getStoredSitePhotos } from "@/lib/data/sitePhotos";

export const metadata: Metadata = { title: "Site Content | Infini Admin" };

export default async function AdminSiteContentPage() {
  await requireRole(["superAdmin", "contentEditor"]);
  const content = await load();
  if (!content) {
    // Never show an empty screen as if nothing had been uploaded.
    return (
      <EmptyState
        title="Site content couldn't be loaded"
        description="The database didn't answer. Nothing on the site has changed. Reload the page to try again."
      />
    );
  }
  return <SiteContentManager photos={content.photos} certificates={content.certificates} />;
}

async function load() {
  try {
    const [photos, certificates] = await Promise.all([getStoredSitePhotos(), listStoredCertificates()]);
    return { photos, certificates };
  } catch (error) {
    console.error("[admin/site-content] could not load:", error);
    return null;
  }
}
