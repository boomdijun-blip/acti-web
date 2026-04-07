import { NextRequest, NextResponse } from "next/server";
import anthropic from "@/lib/claude";

export async function POST(req: NextRequest) {
  console.log("[ACTI AI] generate-questions called");

  if (!process.env.ANTHROPIC_API_KEY) {
    console.warn("[ACTI AI] API key not set");
    return NextResponse.json({ questions: [] });
  }

  try {
    const { customerHistory } = await req.json();
    console.log("[ACTI AI] generate-questions: history length =", Array.isArray(customerHistory) ? customerHistory.length : 0);

    if (!customerHistory || !Array.isArray(customerHistory) || customerHistory.length === 0) {
      return NextResponse.json({ questions: [] });
    }

    const skipKeys = new Set(["고객명", "전화뒷자리", "name", "phoneLast4", "접수시간", "상담ID", "문진ID", "디자이너"]);
    const safeHistory = customerHistory.map((visit: Record<string, string>) => {
      const safe: Record<string, string> = {};
      for (const [k, v] of Object.entries(visit)) {
        if (!skipKeys.has(k) && v) safe[k] = String(v).trim();
      }
      return safe;
    });

    console.log("[ACTI AI] generate-questions: safe history sample =", JSON.stringify(safeHistory[0]).slice(0, 200));

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 15000);

    const message = await anthropic.messages.create(
      {
        model: "claude-haiku-4-5",
        max_tokens: 400,
        messages: [
          {
            role: "user",
            content: `당신은 헤어 디자이너를 돕는 AI입니다. 재방문 고객의 이전 방문 기록을 보고, 이번 방문에서 물어볼 1~2개의 개인화된 질문을 생성해주세요.

이전 방문 기록 (익명):
${JSON.stringify(safeHistory, null, 2)}

개인 정보(이름, 전화번호)는 포함하지 마세요.
질문 작성 시 다음 지침을 따르세요:
- 질문에 반드시 이전 방문 내용을 자연스럽게 언급하세요 (예: '지난번에 레이어드 컷을 하셨는데, 이번에도 비슷한 스타일을 원하시나요?')
- 고객이 '이 살롱이 나를 기억하고 있구나'라고 느끼게 해주세요
- subtext에 '이전 방문 기록을 참고했어요' 같은 설명을 넣으세요
응답은 반드시 아래 JSON 형식으로만 해주세요:
{
  "questions": [
    {
      "id": "ai_q1",
      "text": "질문 텍스트",
      "subtext": "부가 설명 (선택)",
      "type": "single",
      "options": [
        { "value": "option1", "label": "선택지 1" },
        { "value": "option2", "label": "선택지 2" }
      ]
    }
  ]
}`,
          },
        ],
      },
      { signal: controller.signal }
    );

    clearTimeout(timeoutId);

    const content = message.content[0];
    if (content.type !== "text") {
      console.log("[ACTI AI] generate-questions: unexpected content type", content.type);
      return NextResponse.json({ questions: [] });
    }

    console.log("[ACTI AI] generate-questions response:", content.text.slice(0, 200));

    try {
      const parsed = JSON.parse(content.text);
      const questions = parsed.questions || [];
      console.log("[ACTI AI] Generated", questions.length, "questions");
      return NextResponse.json({ questions });
    } catch (parseErr) {
      console.error("[ACTI AI] JSON parse error:", parseErr);
      return NextResponse.json({ questions: [] });
    }
  } catch (error) {
    console.error("[ACTI AI] generate-questions error:", error);
    return NextResponse.json({ questions: [] });
  }
}
