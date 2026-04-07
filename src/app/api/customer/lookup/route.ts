import { NextRequest, NextResponse } from "next/server";
import { getWebhookUrl } from "@/lib/salons";

const designerNameMap: Record<string, string> = {
  "준서": "준서", "준서 원장": "준서",
  "도희": "도희", "도희 실장": "도희",
  "민재": "민재", "민재 디자이너": "민재",
  "우성": "우성", "우성 디자이너": "우성",
  "도하": "도하", "도하 원장": "도하",
};

function resolveDesignerName(input: string): string {
  if (designerNameMap[input]) return designerNameMap[input];
  return input.split(" ")[0];
}

async function fetchFromSheets(url: string): Promise<Record<string, unknown>> {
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
}

export async function POST(req: NextRequest) {
  try {
    const { designerName, name, phone, salonId } = await req.json();
    if (!designerName || !name || !phone) {
      return NextResponse.json({ isReturning: false, visitCount: 0 });
    }

    const webhookUrl = getWebhookUrl(salonId || "acti");
    const resolvedName = resolveDesignerName(designerName);
    const sheetsUrl = `${webhookUrl}?action=consultations&designer=${encodeURIComponent(resolvedName)}`;

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 5000);

    let data: Record<string, unknown>;
    try {
      data = await fetchFromSheets(sheetsUrl);
      clearTimeout(timeoutId);
    } catch (e) {
      clearTimeout(timeoutId);
      console.log("[HAIO] Customer lookup fetch failed:", e);
      return NextResponse.json({ isReturning: false, visitCount: 0 });
    }

    const consultations = (data?.consultations as Record<string, string>[]) || [];
    const trimmedName = name.trim();
    const trimmedPhone = phone.trim();

    const matches = consultations.filter(
      (c) =>
        (c["고객명"] || "").trim() === trimmedName &&
        (c["전화뒷자리"] || "").trim() === trimmedPhone
    );

    if (matches.length === 0) {
      return NextResponse.json({ isReturning: false, visitCount: 0 });
    }

    // 날짜순 정렬 (최신 먼저)
    matches.sort((a, b) => (b["접수시간"] || "").localeCompare(a["접수시간"] || ""));

    const latest = matches[0];

    // 이전 방문 요약
    const lastSummary = [
      latest["시술종류"] || latest["목적"],
      latest["원하는느낌"],
    ]
      .filter(Boolean)
      .join(" · ");

    return NextResponse.json({
      isReturning: true,
      visitCount: matches.length,
      lastVisitDate: latest["접수시간"] || "",
      lastSummary,
      previousAnswers: latest,
      allHistory: matches,
    });
  } catch (error) {
    console.error("[HAIO] Customer lookup error:", error);
    return NextResponse.json({ isReturning: false, visitCount: 0 });
  }
}
