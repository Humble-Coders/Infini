"use client";

import { useState } from "react";
import { Award, ExternalLink, Images } from "lucide-react";
import { CertificatesManager } from "./CertificatesManager";
import { SitePhotosManager } from "./SitePhotosManager";
import { PLACEHOLDER_PHOTOS } from "@/lib/constants/placeholderPhotos";
import type { SitePhotos, StoredCertificate } from "@/lib/types";

/** Real photos and certificate details in place of the ones the site launched with. */
export function SiteContentManager({
  photos: initialPhotos,
  certificates: initialCertificates,
}: {
  photos: SitePhotos;
  certificates: StoredCertificate[];
}) {
  const [tab, setTab] = useState<"photos" | "certificates">("photos");
  const [photos, setPhotos] = useState(initialPhotos);
  const [certificates, setCertificates] = useState(initialCertificates);

  const photosLeft = PLACEHOLDER_PHOTOS.length - Object.keys(photos).length;
  const certificatesLeft = certificates.filter((certificate) => certificate.detailsPending).length;

  const tabs = [
    { id: "photos" as const, label: "Photos", icon: Images, left: photosLeft },
    { id: "certificates" as const, label: "Certificates", icon: Award, left: certificatesLeft },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">Site Content</h1>
          <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
            Replace the placeholder photos and certificate details. Changes go live as soon as you save.
          </p>
        </div>
        <a
          href={tab === "photos" ? "/" : "/certifications"}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-xl border border-border/80 bg-card/60 px-3 py-2 text-xs text-muted-foreground transition-colors hover:border-accent/40 hover:text-foreground"
        >
          <ExternalLink className="size-3.5" aria-hidden="true" />
          View on site
        </a>
      </div>

      <div className="flex flex-wrap items-center gap-2 border-b border-border/70 pb-3">
        {tabs.map(({ id, label, icon: Icon, left }) => (
          <button
            key={id}
            type="button"
            aria-pressed={tab === id}
            onClick={() => setTab(id)}
            className={`flex items-center gap-2 rounded-xl border px-4 py-2 text-xs transition-colors ${
              tab === id
                ? "border-accent/30 bg-accent/15 font-semibold text-accent"
                : "border-transparent font-medium text-muted-foreground hover:bg-card hover:text-foreground"
            }`}
          >
            <Icon className="size-4" aria-hidden="true" />
            {label}
            <span className="tabular-nums text-muted-foreground">
              {left === 0 ? "all done" : `${left} to replace`}
            </span>
          </button>
        ))}
      </div>

      {tab === "photos" ? (
        <SitePhotosManager photos={photos} onChange={setPhotos} />
      ) : (
        <CertificatesManager certificates={certificates} onChange={setCertificates} />
      )}
    </div>
  );
}
