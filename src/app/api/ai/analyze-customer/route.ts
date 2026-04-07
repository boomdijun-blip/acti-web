import { NextRequest, NextResponse } from "next/server";
import anthropic from "@/lib/claude";

export async function POST(req: NextRequest) {
  console.log("[ACTI AI] analyze-customer called");

  if (!process.env.ANTHROPIC_API_KEY) {
    console.warn("[ACTI AI] API key not set");
    return NextResponse.json({ analysis: null });
  }

  try {
    const { allHistory, currentAnswers } = await req.json();
    console.log("[ACTI AI] analyze-customer: history length =", Array.isArray(allHistory) ? allHistory.length : 0);

    // Anonymize: remove personal fields before sending to Claude
    const anonymize = (obj: Record<string, string>) => {
      const skipKeys = new Set(["고객명", "전화뒷자리", "name", "phoneLast4", "접수시간", "상담ID", "문진ID", "디자이너"]);
      const result: Record<string, string> = {};
      for (const [k, v] of Object.entries(obj)) {
        if (!skipKeys.has(k) && v) result[k] = String(v).trim();
      }
      return result;
    };

    const safeHistory = Array.isArray(allHistory)
      ? allHistory.map((v: Record<string, string>) => anonymize(v))
      : [];
    const safeCurrentAnswers = currentAnswers ? anonymize(currentAnswers) : {};

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 15000);

    const message = await anthropic.messages.create(
      {
        model: "claude-haiku-4-5",
        max_tokens: 600,
        messages: [
          {
            role: "user",
            content: `당신은 헤어 디자이너를 돕는 AI 어시스턴트입니다. 고객의 방문 이력과 현재 상담 내용을 분석하여 디자이너에게 유용한 인사이트를 제공해주세요.

이전 방문 이력 (익명, 최대 5건):
${JSON.stringify(safeHistory.slice(0, 5), null, 2)}

현재 상담 내용:
${JSON.stringify(safeCurrentAnswers, null, 2)}

개인 정보(이름, 전화번호)는 포함하지 마세요.
다음 지침을 따르세요:
- suggestion(시술 제안)은 구체적으로 작성하세요. '점진적인 변화를 제안하되'가 아니라 '이전에 C컬 펌을 하셨으니, 이번엔 S컬로 변화를 주되 기장은 유지하는 것을 추천합니다' 수준으로.
- talkingPoint(대화 포인트)는 디자이너가 바로 말할 수 있는 실제 대화 문장으로 작성하세요.
응답은 반드시 아래 JSON 형식으로만 해주세요:
{
  "personality": "고객 성향 한 줄 요약 (예: 변화를 원하지만 신중한 타입)",
  "pattern": "방문 패턴 (예: 2~3개월마다 방문, 주로 펌 시술)",
  "concern": "주요 고민/우려 사항",
  "suggestion": "시술 제안 또는 상담 팁 (구체적으로)",
  "talkingPoint": "대화 시작 추천 문장 (디자이너가 바로 말할 수 있게)",
  "riskLevel": "low | medium | high"
}`,
          },
        ],
      },
      { signal: controller.signal }
    );

    clearTimeout(timeoutId);

    const content = message.content[0];
    if (content.type !== "text") {
      console.log("[ACTI AI] analyze-customer: unexpected content type", content.type);
      return NextResponse.json({ analysis: null });
    }

    console.log("[ACTI AI] analyze-customer response:", content.text.slice(0, 200));

    try {
      const parsed = JSON.parse(content.text);
      console.log("[ACTI AI] Customer analysis generated successfully");
      return NextResponse.json({ analysis: parsed });
    } catch (parseErr) {
      console.error("[ACTI AI] JSON parse error:", parseErr);
      // Try to extract JSON from response
      const jsonMatch = content.text.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        try {
          const extracted = JSON.parse(jsonMatch[0]);
          console.log("[ACTI AI] Extracted JSON from response");
          return NextResponse.json({ analysis: extracted });
        } catch {
          // Failed to extract
        }
      }
      return NextResponse.json({ analysis: null });
    }
  } catch (error) {
    console.error("[ACTI AI] analyze-customer error:", error);
    return NextResponse.json({ analysis: null });
  }
}
