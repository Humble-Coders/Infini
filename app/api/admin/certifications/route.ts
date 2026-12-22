import "server-only";

import { NextRequest, NextResponse } from "next/server";
import { requireApiRole, CONTENT_ROLES } from "@/lib/auth/requireApiRole";
import { deleteStoredCertificate, listStoredCertificates, saveStoredCertificate } from "@/lib/data/certificationsStorage";
import { revalidatePublicContent } from "@/lib/data/contentCache";
import { hasPlaceholderNumber } from "@/lib/constants/placeholderCertificates";
import type { CertificateInput } from "@/lib/types";
import { isUploadedFileUrl } from "@/lib/uploadedFileUrl";

/** Firestore document ids we create or were seeded with; never a path. */
const VALID_ID = /^[\w-]{1,128}$/;

function isDay(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
}

/** The checked certificate, or the reason it can't be saved. */
function parse(body: Record<string, unknown> | null): CertificateInput | string {
  const text = (key: string, max: number) => (typeof body?.[key] === "string" ? (body[key] as string).trim().slice(0, max) : "");
  const id = text("id", 200);
  const input: CertificateInput = {
    ...(id ? { id } : {}),
    name: text("name", 120),
    certificateNumber: text("certificateNumber", 80),
    description: text("description", 500),
    issuedDate: text("issuedDate", 10),
    validUntil: text("validUntil", 10),
    fileUrl: text("fileUrl", 1000),
    published: body?.published === true,
  };
  if (id && !VALID_ID.test(id)) return "Unknown certificate.";
  if (!input.name) return "Enter the certificate name.";
  if (!input.certificateNumber) return "Enter the certificate number.";
  if (hasPlaceholderNumber(input.certificateNumber)) return "That is the placeholder number. Enter the real one from the certificate.";
  if (!isDay(input.issuedDate)) return "Enter the issue date.";
  if (input.validUntil && !isDay(input.validUntil)) return "Enter a valid expiry date, or leave it empty.";
  if (input.validUntil && input.validUntil <= input.issuedDate) return "The expiry date must be after the issue date.";
  if (input.fileUrl && !isUploadedFileUrl(input.fileUrl)) return "Upload the PDF again.";
  return input;
}

export async function GET(request: NextRequest) {
  const guard = await requireApiRole(request, CONTENT_ROLES);
  if (guard.error) return guard.error;
  try {
    return NextResponse.json({ ok: true, certificates: await listStoredCertificates() });
  } catch (error) {
    console.error("[api/admin/certifications] GET error:", error);
    return NextResponse.json({ error: "The certificates couldn't be loaded." }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const guard = await requireApiRole(request, CONTENT_ROLES);
  if (guard.error) return guard.error;

  const input = parse((await request.json().catch(() => null)) as Record<string, unknown> | null);
  if (typeof input === "string") return NextResponse.json({ error: input }, { status: 400 });
  try {
    const id = await saveStoredCertificate(input);
    revalidatePublicContent();
    return NextResponse.json({ ok: true, id });
  } catch (error) {
    console.error("[api/admin/certifications] POST error:", error);
    return NextResponse.json({ error: "The certificate couldn't be saved. Please try again." }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  const guard = await requireApiRole(request, CONTENT_ROLES);
  if (guard.error) return guard.error;

  const id = request.nextUrl.searchParams.get("id") ?? "";
  if (!VALID_ID.test(id)) return NextResponse.json({ error: "Unknown certificate." }, { status: 400 });
  try {
    await deleteStoredCertificate(id);
    revalidatePublicContent();
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("[api/admin/certifications] DELETE error:", error);
    return NextResponse.json({ error: "The certificate couldn't be deleted. Please try again." }, { status: 500 });
  }
}
