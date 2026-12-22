import "server-only";

import { NextRequest, NextResponse } from "next/server";
import { requireApiRole, CONTENT_ROLES } from "@/lib/auth/requireApiRole";
import { revalidatePublicContent } from "@/lib/data/contentCache";
import { getStoredSitePhotos, isPlaceholderPhotoId, removeSitePhoto, saveSitePhoto } from "@/lib/data/sitePhotos";
import { isUploadedFileUrl } from "@/lib/uploadedFileUrl";

const MAX_ALT = 200;

export async function GET(request: NextRequest) {
  const guard = await requireApiRole(request, CONTENT_ROLES);
  if (guard.error) return guard.error;
  try {
    return NextResponse.json({ ok: true, photos: await getStoredSitePhotos() });
  } catch (error) {
    console.error("[api/admin/site-photos] GET error:", error);
    return NextResponse.json({ error: "The photos couldn't be loaded." }, { status: 500 });
  }
}

/** Replaces one placeholder: `{ id, src, alt }`. */
export async function POST(request: NextRequest) {
  const guard = await requireApiRole(request, CONTENT_ROLES);
  if (guard.error) return guard.error;

  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const id = typeof body?.id === "string" ? body.id : "";
  const src = typeof body?.src === "string" ? body.src.trim() : "";
  const alt = typeof body?.alt === "string" ? body.alt.trim().slice(0, MAX_ALT) : "";
  if (!isPlaceholderPhotoId(id)) return NextResponse.json({ error: "Unknown photo." }, { status: 400 });
  if (!isUploadedFileUrl(src)) return NextResponse.json({ error: "Upload a photo first." }, { status: 400 });
  if (!alt) return NextResponse.json({ error: "Describe what the photo shows." }, { status: 400 });

  try {
    await saveSitePhoto(id, { src, alt });
    revalidatePublicContent();
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("[api/admin/site-photos] POST error:", error);
    return NextResponse.json({ error: "The photo couldn't be saved. Please try again." }, { status: 500 });
  }
}

/** Goes back to the placeholder: `?id=`. */
export async function DELETE(request: NextRequest) {
  const guard = await requireApiRole(request, CONTENT_ROLES);
  if (guard.error) return guard.error;

  const id = request.nextUrl.searchParams.get("id") ?? "";
  if (!isPlaceholderPhotoId(id)) return NextResponse.json({ error: "Unknown photo." }, { status: 400 });
  try {
    await removeSitePhoto(id);
    revalidatePublicContent();
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("[api/admin/site-photos] DELETE error:", error);
    return NextResponse.json({ error: "The photo couldn't be removed. Please try again." }, { status: 500 });
  }
}
