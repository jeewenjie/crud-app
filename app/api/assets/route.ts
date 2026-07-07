import { NextRequest, NextResponse } from "next/server";
import { listAssets, createAsset } from "@/lib/db";
import { validateAsset } from "@/lib/validate";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const assets = listAssets({
    country: sp.get("country") || undefined,
    type: sp.get("type") || undefined,
    category: sp.get("category") || undefined,
    q: sp.get("q") || undefined,
    sort: sp.get("sort") || undefined,
  });
  return NextResponse.json({ assets });
}

export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "invalid JSON body" }, { status: 400 });
  }

  const result = validateAsset(body);
  if (!result.ok) {
    return NextResponse.json({ error: "validation failed", details: result.errors }, { status: 400 });
  }

  const asset = createAsset(result.value!);
  return NextResponse.json({ asset }, { status: 201 });
}
