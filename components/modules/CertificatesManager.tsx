"use client";

import { useRef, useState, type FormEvent } from "react";
import { FileText, Plus, UploadCloud } from "lucide-react";
import { toast } from "sonner";
import { DeleteConfirmDialog } from "@/components/admin/DeleteConfirmDialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { adminRequest } from "@/lib/adminRequest";
import { uploadAdminFile } from "@/lib/storage/uploadAdminFile";
import type { StoredCertificate } from "@/lib/types";

const NEW: StoredCertificate = {
  id: "",
  name: "",
  certificateNumber: "",
  description: "",
  issuedDate: "",
  validUntil: "",
  fileUrl: "",
  published: true,
  detailsPending: false,
};

function day(value: string): string {
  return new Date(value).toLocaleDateString("en-IN", { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" });
}

/** What visitors see for this certificate right now, in the admin's words. */
function status(certificate: StoredCertificate): { label: string; tone: string; note: string } {
  const today = new Date().toISOString().slice(0, 10);
  if (!certificate.published) return { label: "Hidden", tone: "bg-secondary text-foreground", note: "Not shown on the site." };
  if (certificate.detailsPending) {
    return {
      label: "Needs real details",
      tone: "bg-accent text-accent-foreground",
      note: "The site shows only the name and “Details on request” until you enter the real number and dates.",
    };
  }
  if (certificate.validUntil && certificate.validUntil < today) {
    return { label: "Expired", tone: "bg-accent text-accent-foreground", note: "Expired certificates are not shown. Enter the renewed dates." };
  }
  return {
    label: "Live",
    tone: "bg-emerald-700 text-white",
    note: `No. ${certificate.certificateNumber} · ${certificate.validUntil ? `valid to ${day(certificate.validUntil)}` : "no expiry"} · ${
      certificate.fileUrl ? "PDF available" : "no PDF yet"
    }`,
  };
}

export function CertificatesManager({
  certificates,
  onChange,
}: {
  certificates: StoredCertificate[];
  onChange: (certificates: StoredCertificate[]) => void;
}) {
  const [editing, setEditing] = useState<string | null>(null);

  function saved(certificate: StoredCertificate) {
    const exists = certificates.some(({ id }) => id === certificate.id);
    onChange(exists ? certificates.map((item) => (item.id === certificate.id ? certificate : item)) : [...certificates, certificate]);
    setEditing(null);
  }

  return (
    <div className="space-y-4">
      {certificates.map((certificate) => {
        const { label, tone, note } = status(certificate);
        return (
          <article key={certificate.id} className="rounded-2xl border border-border/80 bg-card/60 p-5">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2.5">
                  <h2 className="text-base font-semibold text-foreground">{certificate.name}</h2>
                  <span className={`rounded-full px-2.5 py-1 text-[11px] font-medium ${tone}`}>{label}</span>
                </div>
                <p className="mt-1.5 max-w-2xl text-sm text-muted-foreground">{note}</p>
              </div>
              {editing !== certificate.id && (
                <div className="flex items-center gap-2">
                  <Button size="sm" variant={certificate.detailsPending ? "default" : "secondary"} onClick={() => setEditing(certificate.id)}>
                    {certificate.detailsPending ? "Enter details" : "Edit"}
                  </Button>
                  <DeleteConfirmDialog
                    trigger={
                      <Button size="sm" variant="secondary">
                        Delete
                      </Button>
                    }
                    title={`Delete ${certificate.name}?`}
                    description="It will be removed from every page. This can't be undone. To take it down for now, edit it and turn off “Show on site”."
                    successMessage={`${certificate.name} deleted.`}
                    onConfirm={async () => {
                      await adminRequest(`/api/admin/certifications?id=${encodeURIComponent(certificate.id)}`, "DELETE");
                      onChange(certificates.filter(({ id }) => id !== certificate.id));
                    }}
                  />
                </div>
              )}
            </div>
            {editing === certificate.id && <CertificateForm certificate={certificate} onSaved={saved} onCancel={() => setEditing(null)} />}
          </article>
        );
      })}

      {editing === "new" ? (
        <article className="rounded-2xl border border-border/80 bg-card/60 p-5">
          <h2 className="text-base font-semibold text-foreground">New certificate</h2>
          <CertificateForm certificate={NEW} onSaved={saved} onCancel={() => setEditing(null)} />
        </article>
      ) : (
        <Button variant="secondary" onClick={() => setEditing("new")}>
          <Plus className="size-4" aria-hidden="true" />
          Add certificate
        </Button>
      )}
    </div>
  );
}

function CertificateForm({
  certificate,
  onSaved,
  onCancel,
}: {
  certificate: StoredCertificate;
  onSaved: (certificate: StoredCertificate) => void;
  onCancel: () => void;
}) {
  // Stand-in values start empty, so they can't be saved back by accident.
  const [draft, setDraft] = useState<StoredCertificate>(() =>
    certificate.detailsPending ? { ...certificate, certificateNumber: "", issuedDate: "", validUntil: "" } : certificate
  );
  const [busy, setBusy] = useState<"saving" | "uploading" | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const field = (name: string) => `${name}-${certificate.id || "new"}`;
  const set = (patch: Partial<StoredCertificate>) => setDraft((current) => ({ ...current, ...patch }));

  async function upload(file: File) {
    if (file.type !== "application/pdf") {
      toast.error("Choose a PDF file.");
      return;
    }
    setBusy("uploading");
    try {
      const { url } = await uploadAdminFile(file);
      set({ fileUrl: url });
      toast.success("PDF uploaded. Save the certificate to publish it.");
    } catch (error) {
      toast.error((error as Error).message);
    } finally {
      setBusy(null);
    }
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy("saving");
    try {
      const { detailsPending: _pending, ...input } = draft;
      const { id } = await adminRequest<{ id: string }>("/api/admin/certifications", "POST", input);
      toast.success(`${draft.name} saved.`);
      onSaved({ ...draft, id, detailsPending: false });
    } catch (error) {
      toast.error((error as Error).message);
      setBusy(null);
    }
  }

  return (
    <form onSubmit={(event) => void submit(event)} className="mt-5 grid gap-4 border-t border-border/60 pt-5 sm:grid-cols-2">
      <div className="space-y-2">
        <Label htmlFor={field("name")}>Certificate name</Label>
        <Input id={field("name")} required maxLength={120} value={draft.name} placeholder="ISO 9001:2015" onChange={(e) => set({ name: e.target.value })} />
      </div>
      <div className="space-y-2">
        <Label htmlFor={field("number")}>Certificate number</Label>
        <Input id={field("number")} required maxLength={80} value={draft.certificateNumber} placeholder="As printed on the certificate" onChange={(e) => set({ certificateNumber: e.target.value })} />
      </div>
      <div className="space-y-2">
        <Label htmlFor={field("issued")}>Issue date</Label>
        <Input id={field("issued")} type="date" required value={draft.issuedDate} className="[color-scheme:dark]" onChange={(e) => set({ issuedDate: e.target.value })} />
      </div>
      <div className="space-y-2">
        <Label htmlFor={field("expiry")}>Expiry date</Label>
        <Input id={field("expiry")} type="date" min={draft.issuedDate || undefined} value={draft.validUntil} className="[color-scheme:dark]" aria-describedby={field("expiry-help")} onChange={(e) => set({ validUntil: e.target.value })} />
        <p id={field("expiry-help")} className="text-xs text-muted-foreground">
          Leave empty if it doesn&apos;t expire. Expired certificates come off the site automatically.
        </p>
      </div>
      <div className="space-y-2 sm:col-span-2">
        <Label htmlFor={field("description")}>Description</Label>
        <Textarea id={field("description")} maxLength={500} value={draft.description} onChange={(e) => set({ description: e.target.value })} />
      </div>
      <div className="space-y-2">
        <p className="text-sm leading-none font-medium">Certificate PDF</p>
        <input
          ref={fileRef}
          type="file"
          accept="application/pdf"
          className="hidden"
          aria-label="Choose the certificate PDF"
          onChange={(event) => {
            const file = event.target.files?.[0];
            event.target.value = "";
            if (file) void upload(file);
          }}
        />
        <div className="flex flex-wrap items-center gap-3">
          <Button type="button" size="sm" variant="secondary" disabled={busy !== null} onClick={() => fileRef.current?.click()}>
            <UploadCloud className="size-4" aria-hidden="true" />
            {busy === "uploading" ? "Uploading…" : draft.fileUrl ? "Replace PDF" : "Upload PDF"}
          </Button>
          {draft.fileUrl && (
            <>
              <a href={draft.fileUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-xs text-accent hover:underline">
                <FileText className="size-3.5" aria-hidden="true" />
                Open PDF
              </a>
              <button type="button" className="text-xs text-muted-foreground hover:text-foreground hover:underline" onClick={() => set({ fileUrl: "" })}>
                Remove
              </button>
            </>
          )}
        </div>
      </div>
      <div className="flex items-center gap-3 self-end">
        <Switch id={field("published")} checked={draft.published} onCheckedChange={(published) => set({ published })} />
        <Label htmlFor={field("published")}>Show on site</Label>
      </div>
      <div className="flex gap-2 sm:col-span-2">
        <Button type="submit" disabled={busy !== null}>
          {busy === "saving" ? "Saving…" : "Save certificate"}
        </Button>
        <Button type="button" variant="secondary" disabled={busy !== null} onClick={onCancel}>
          Cancel
        </Button>
      </div>
    </form>
  );
}
