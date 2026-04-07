import { NextRequest, NextResponse } from "next/server";
import { getWebhookUrl } from "@/lib/salons";

// Google Apps Script는 GET 요청 시 리다이렉트를 거침
// 리다이렉트를 따라가서 JSON을 받아오는 헬퍼
async function fetchFromSheets(url: string): Promise<Record<string, unknown>> {
  try {
    const res = await fetch(url, {
      cache: "no-store",
      redirect: "follow",
    });

    // Apps Script는 때때로 HTML 리다이렉트 페이지를 반환
    const text = await res.text();

    // JSON 파싱 시도
    try {
      return JSON.parse(text);
    } catch {
      // HTML 리다이렉트인 경우 URL 추출해서 재요청
      const match = text.match(/https:\/\/script\.googleusercontent\.com[^"']*/);
      if (match) {
        const redirectRes = await fetch(match[0], { cache: "no-store" });
        return await redirectRes.json();
      }
      console.error("[HAIO] 스프레드시트 응답 파싱 실패:", text.substring(0, 200));
      return {};
    }
  } catch (e) {
    console.error("[HAIO] 스프레드시트 요청 실패:", e);
    return {};
  }
}

export async function GET(req: NextRequest) {
  const designerId = req.nextUrl.searchParams.get("designerId");
  const salonId = req.nextUrl.searchParams.get("salonId") || "acti";

  if (!designerId) {
    return NextResponse.json({ error: "Missing designerId" }, { status: 400 });
  }

  const webhookUrl = getWebhookUrl(salonId);
  if (!webhookUrl) {
    console.error("[HAIO] webhookUrl 미설정 (salonId:", salonId, ")");
    return NextResponse.json({ consultations: [] });
  }

  const designerNames: Record<string, string> = {
    junseo: "준서",
    dohee: "도희",
    minjae: "민재",
    woosung: "우성",
    doha: "도하",
  };
  const designerName = designerNames[designerId] || designerId;

  try {
    // 구글 스프레드시트에서 데이터 읽기 (병렬)
    const [data, treatData, reviewData] = await Promise.all([
      fetchFromSheets(`${webhookUrl}?action=consultations&designer=${encodeURIComponent(designerName)}`),
      fetchFromSheets(`${webhookUrl}?action=treatments&designer=${encodeURIComponent(designerName)}`),
      fetchFromSheets(`${webhookUrl}?action=reviews&designer=${encodeURIComponent(designerName)}`),
    ]);

    const consultations_raw = (data as { consultations?: Record<string, string>[] }).consultations || [];
    const treatments_raw = (treatData as { treatments?: Record<string, string>[] }).treatments || [];
    const reviews_raw = (reviewData as { reviews?: Record<string, string>[] }).reviews || [];

    // 시술기록된/리뷰된 고객명 목록
    const treatedNames = new Set(treatments_raw.map((t) => t["고객명"]));
    const reviewedNames = new Set(reviews_raw.map((r) => r["고객명"]));

    // 문진 데이터를 admin 페이지 형식으로 변환
    const consultations = consultations_raw.map((c, i) => ({
      id: String(c._rowIndex || i),
      userName: (c["고객명"] || "이름 미입력").trim(),
      phoneLast4: (c["전화뒷자리"] || "").trim(),
      status: treatedNames.has((c["고객명"] || "").trim()) ? "treated" : "pending",
      createdAt: c["접수시간"] || new Date().toISOString(),
      briefing: null,
      answers: c,
      hasTreatment: treatedNames.has(c["고객명"]),
      hasReview: reviewedNames.has(c["고객명"]),
    }));

    return NextResponse.json({ consultations, reviews: reviews_raw, treatments: treatments_raw });
  } catch (e) {
    console.error("Admin fetch error:", e);
    return NextResponse.json({ consultations: [], reviews: [], treatments: [] });
  }
}
