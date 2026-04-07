import { NextRequest, NextResponse } from "next/server";
import { getWebhookUrl } from "@/lib/salons";

async function fetchFromSheets(url: string): Promise<Record<string, unknown>> {
  try {
    const res = await fetch(url, { cache: "no-store", redirect: "follow" });
    const text = await res.text();
    try {
      return JSON.parse(text);
    } catch {
      const match = text.match(/https:\/\/script\.googleusercontent\.com[^"']*/);
      if (match) {
        const redirectRes = await fetch(match[0], { cache: "no-store" });
        return await redirectRes.json();
      }
      return {};
    }
  } catch {
    return {};
  }
}

const designerNames: Record<string, string> = {
  junseo: "준서",
  dohee: "도희",
  minjae: "민재",
  woosung: "우성",
  doha: "도하",
};

export async function GET(req: NextRequest) {
  const cid = req.nextUrl.searchParams.get("cid");
  const designerId = req.nextUrl.searchParams.get("designerId");
  const salonId = req.nextUrl.searchParams.get("salonId") || "acti";

  if (!cid || !designerId) {
    return NextResponse.json({ name: null }, { status: 400 });
  }

  const webhookUrl = getWebhookUrl(salonId);
  if (!webhookUrl) {
    return NextResponse.json({ name: null });
  }

  const designerName = designerNames[designerId] || designerId;

  try {
    const data = await fetchFromSheets(
      `${webhookUrl}?action=consultations&designer=${encodeURIComponent(designerName)}`
    );
    const consultations = (data as { consultations?: Record<string, string>[] }).consultations || [];

    // cid가 rowIndex인 경우 (어드민에서 생성한 링크)
    const rowMatch = consultations.find(
      (c) => String(c._rowIndex) === cid
    );
    if (rowMatch) {
      return NextResponse.json({ name: rowMatch["고객명"] || null });
    }

    // cid가 consultationId인 경우 (문진 완료 후 생성한 링크)
    const idMatch = consultations.find(
      (c) => c["문진ID"] === cid
    );
    if (idMatch) {
      return NextResponse.json({ name: idMatch["고객명"] || null });
    }

    return NextResponse.json({ name: null });
  } catch {
    return NextResponse.json({ name: null });
  }
}
