"use client";

import { useEffect, useRef, useState } from "react";
import { UploadCloud } from "lucide-react";
import { toast } from "sonner";
import { AdminImage } from "@/components/admin/media/AdminImage";
import { DeleteConfirmDialog } from "@/components/admin/DeleteConfirmDialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PLACEHOLDER_PHOTOS, type PlaceholderPhoto } from "@/lib/constants/placeholderPhotos";
import { adminRequest } from "@/lib/adminRequest";
import { uploadAdminFile } from "@/lib/storage/uploadAdminFile";
import type { SitePhotos, SitePhotoValue } from "@/lib/types";

export function SitePhotosManager({ photos, onChange }: { photos: SitePhotos; onChange: (photos: SitePhotos) => void }) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {PLACEHOLDER_PHOTOS.map((placeholder) => (
        <PhotoCard
          key={placeholder.id}
          placeholder={placeholder}
          own={photos[placeholder.id]}
          onSaved={(photo) => onChange({ ...photos, [placeholder.id]: photo })}
          onRemoved={() => {
            const { [placeholder.id]: _removed, ...rest } = photos;
            onChange(rest);
          }}
        />
      ))}
    </div>
  );
}

function PhotoCard({
  placeholder,
  own,
  onSaved,
  onRemoved,
}: {
  placeholder: PlaceholderPhoto;
  own: SitePhotoValue | undefined;
  onSaved: (photo: SitePhotoValue) => void;
  onRemoved: () => void;
}) {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [alt, setAlt] = useState(own?.alt ?? "");
  const [saving, setSaving] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const altId = `alt-${placeholder.id}`;

  // Release the browser's copy of the chosen file once it is no longer shown.
  useEffect(() => () => void (preview && URL.revokeObjectURL(preview)), [preview]);

  function choose(next: File | null) {
    setFile(next);
    setPreview(next ? URL.createObjectURL(next) : null);
  }

  const changed = Boolean(file) || (own !== undefined && alt.trim() !== own.alt);

  async function save() {
    setSaving(true);
    try {
      const src = file ? (await uploadAdminFile(file)).url : own?.src;
      if (!src) return;
      const photo = { src, alt: alt.trim() };
      await adminRequest("/api/admin/site-photos", "POST", { id: placeholder.id, ...photo });
      onSaved(photo);
      choose(null);
      toast.success(`${placeholder.label} photo is live.`);
    } catch (error) {
      toast.error((error as Error).message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <article className="flex flex-col overflow-hidden rounded-2xl border border-border/80 bg-card/60">
      <div className="relative aspect-[3/2] bg-background">
        {preview ? (
          // eslint-disable-next-line @next/next/no-img-element -- a local file the optimizer can't reach
          <img src={preview} alt="" className="h-full w-full object-cover" />
        ) : (
          <AdminImage src={own?.src ?? placeholder.src} alt="" sizes="(min-width: 1280px) 33vw, (min-width: 640px) 50vw, 100vw" />
        )}
        <span
          className={`absolute left-3 top-3 rounded-full px-2.5 py-1 text-[11px] font-medium ${
            file ? "bg-foreground text-background" : own ? "bg-emerald-700 text-white" : "bg-accent text-accent-foreground"
          }`}
        >
          {file ? "Not saved yet" : own ? "Your photo" : "Placeholder"}
        </span>
      </div>

      <div className="flex flex-1 flex-col gap-4 p-4">
        <div>
          <h2 className="text-sm font-semibold text-foreground">{placeholder.label}</h2>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">Shown on: {placeholder.usedOn}</p>
        </div>

        {(file || own) && (
          <div className="space-y-2">
            <Label htmlFor={altId} className="text-xs">
              What does the photo show?
            </Label>
            <Input
              id={altId}
              value={alt}
              maxLength={200}
              placeholder="e.g. Polished turbine blade on an inspection table"
              onChange={(event) => setAlt(event.target.value)}
            />
          </div>
        )}

        <div className="mt-auto flex flex-wrap items-center gap-2">
          <input
            ref={inputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="hidden"
            aria-label={`Choose a photo for ${placeholder.label}`}
            onChange={(event) => {
              const next = event.target.files?.[0];
              event.target.value = "";
              if (next) choose(next);
            }}
          />
          {changed ? (
            <>
              <Button size="sm" disabled={saving || !alt.trim()} onClick={() => void save()}>
                {saving ? "Saving…" : file ? "Save photo" : "Save description"}
              </Button>
              <Button
                size="sm"
                variant="secondary"
                disabled={saving}
                onClick={() => {
                  choose(null);
                  setAlt(own?.alt ?? "");
                }}
              >
                Cancel
              </Button>
            </>
          ) : (
            <Button size="sm" variant="secondary" onClick={() => inputRef.current?.click()}>
              <UploadCloud className="size-4" aria-hidden="true" />
              {own ? "Change photo" : "Upload photo"}
            </Button>
          )}
          {own && !changed && (
            <DeleteConfirmDialog
              trigger={
                <button type="button" className="px-2 py-1 text-xs text-muted-foreground underline-offset-4 hover:text-foreground hover:underline">
                  Use placeholder
                </button>
              }
              title="Go back to the placeholder?"
              description={`The placeholder will show again on: ${placeholder.usedOn}.`}
              successMessage="The placeholder is showing again."
              onConfirm={async () => {
                await adminRequest(`/api/admin/site-photos?id=${encodeURIComponent(placeholder.id)}`, "DELETE");
                setAlt("");
                onRemoved();
              }}
            />
          )}
        </div>
      </div>
    </article>
  );
}
