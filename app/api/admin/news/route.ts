import "server-only";

import { NextRequest, NextResponse } from "next/server";
import { requireApiRole, CONTENT_ROLES } from "@/lib/auth/requireApiRole";
import { sanitizeInput } from "@/lib/security/sanitize";
import {
  getStoredArticles,
  saveStoredArticle,
  deleteStoredArticle,
} from "@/lib/data/newsStorage";
import { revalidatePublicContent } from "@/lib/data/contentCache";

export async function GET(request: NextRequest) {
  try {
    const guard = await requireApiRole(request, CONTENT_ROLES);
    if (guard.error) return guard.error;

    const articles = await getStoredArticles();
    return NextResponse.json({ ok: true, articles });
  } catch (error) {
    console.error("[api/admin/news] GET error:", error);
    return NextResponse.json({ error: "Failed to load data" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const guard = await requireApiRole(request, CONTENT_ROLES);
    if (guard.error) return guard.error;

    const rawPayload = await request.json().catch(() => ({}));
    const payload = sanitizeInput(rawPayload);
    const { title, excerpt } = payload;

    if (!title || !excerpt) {
      return NextResponse.json({ error: "Title and excerpt are required" }, { status: 400 });
    }

    const savedArticle = await saveStoredArticle(payload);

    revalidatePublicContent();

    return NextResponse.json({ ok: true, article: savedArticle });
  } catch (error) {
    console.error("[api/admin/news] POST error:", error);
    return NextResponse.json({ error: "Failed to save article" }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const guard = await requireApiRole(request, CONTENT_ROLES);
    if (guard.error) return guard.error;

    const { searchParams } = new URL(request.url);
    const rawId = searchParams.get("id");
    const id = rawId ? sanitizeInput(rawId) : null;

    if (!id) {
      return NextResponse.json({ error: "Missing article id" }, { status: 400 });
    }

    await deleteStoredArticle(id);

    revalidatePublicContent();

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("[api/admin/news] DELETE error:", error);
    return NextResponse.json({ error: "Failed to delete article" }, { status: 500 });
  }
}
