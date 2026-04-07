import { NextRequest, NextResponse } from "next/server";
import anthropic from "@/lib/claude";

// Simple in-memory cache
const insightCache = new Map<string, { data: unknown; timestamp: number }>();
const CACHE_TTL = 1000 * 60 * 30; // 30 minutes

export async function POST(req: NextRequest) {
  console.log("[ACTI AI] monthly-insight called");

  if (!process.env.ANTHROPIC_API_KEY) {
    console.warn("[ACTI AI] API key not set");
    return NextResponse.json({ insight: null });
  }

  try {
    const { month, year, designerName, consultations, reviews } = await req.json();
    console.log("[ACTI AI] monthly-insight:", { month, year, designerName, consultCount: Array.isArray(consultations) ? consultations.length : 0, reviewCount: Array.isArray(reviews) ? reviews.length : 0 });

    if (!month || !year || !designerName) {
      return NextResponse.json({ insight: null });
    }

    const cacheKey = `${designerName}-${year}-${month}`;
    const cached = insightCache.get(cacheKey);
    if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
      console.log("[ACTI AI] monthly-insight: returning cached result");
      return NextResponse.json({ insight: cached.data });
    }

    // Anonymize consultations: remove personal fields
    const skipKeys = new Set(["고객명", "전화뒷자리", "name", "phoneLast4"]);
    const safeConsultations = Array.isArray(consultations)
      ? consultations.slice(0, 50).map((c: Record<string, unknown>) => {
          const safe: Record<string, unknown> = {};
          for (const [k, v] of Object.entries(c)) {
            if (!skipKeys.has(k) && v !== undefined) safe[k] = v;
          }
          return safe;
        })
      : [];

    const safeReviews = Array.isArray(reviews)
      ? reviews.slice(0, 50).map((r: Record<string, unknown>) => {
          const safe: Record<string, unknown> = {};
          for (const [k, v] of Object.entries(r)) {
            if (!skipKeys.has(k) && v !== undefined) safe[k] = v;
          }
          return safe;
        })
      : [];

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 15000);

    const message = await anthropic.messages.create(
      {
        model: "claude-haiku-4-5",
        max_tokens: 800,
        messages: [
          {
            role: "user",
            content: `당신은 헤어 살롱 디자이너를 위한 AI 비즈니스 어드바이저입니다. ${year}년 ${month}월 데이터를 분석하여 인사이트를 제공해주세요.

상담 데이터 (익명, 최대 50건):
${JSON.stringify(safeConsultations, null, 2)}

리뷰 데이터 (익명, 최대 50건):
${JSON.stringify(safeReviews, null, 2)}

개인 정보는 포함하지 마세요.
전월과 비교하여 변화 추이도 분석해주세요. summary에 '전월 대비 ~' 형태의 비교를 포함하세요.
응답은 반드시 아래 JSON 형식으로만 해주세요:
{
  "summary": "이번 달 전체 요약 (2~3문장, 전월 대비 변화 포함)",
  "trends": "주요 트렌드 (고객 성향, 선호 시술 등)",
  "strengths": "이번 달 잘된 점",
  "improvements": "개선이 필요한 부분",
  "nextMonthSuggestion": "다음 달을 위한 제안",
  "monthOverMonth": "전월 대비 변화 요약 (예: 상담 건수 20% 증가, 펌 시술 선호도 상승)"
}`,
          },
        ],
      },
      { signal: controller.signal }
    );

    clearTimeout(timeoutId);

    const content = message.content[0];
    if (content.type !== "text") {
      console.log("[ACTI AI] monthly-insight: unexpected content type", content.type);
      return NextResponse.json({ insight: null });
    }

    console.log("[ACTI AI] monthly-insight response:", content.text.slice(0, 200));

    try {
      const parsed = JSON.parse(content.text);
      // Cache the result
      insightCache.set(cacheKey, { data: parsed, timestamp: Date.now() });
      console.log("[ACTI AI] Monthly insight generated and cached");
      return NextResponse.json({ insight: parsed });
    } catch (parseErr) {
      console.error("[ACTI AI] JSON parse error:", parseErr);
      // Try to extract JSON from response
      const jsonMatch = content.text.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        try {
          const extracted = JSON.parse(jsonMatch[0]);
          insightCache.set(cacheKey, { data: extracted, timestamp: Date.now() });
          console.log("[ACTI AI] Extracted JSON from response and cached");
          return NextResponse.json({ insight: extracted });
        } catch {
          // Failed to extract
        }
      }
      return NextResponse.json({ insight: null });
    }
  } catch (error) {
    console.error("[ACTI AI] monthly-insight error:", error);
    return NextResponse.json({ insight: null });
  }
}
