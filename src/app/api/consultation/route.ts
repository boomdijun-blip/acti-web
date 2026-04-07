import { NextResponse } from "next/server";
import { generateBriefing } from "@/lib/briefing";
import { getDesigner } from "@/lib/designers";
import { sendConsultationToSheets } from "@/lib/sheets";

function generateConsultationId(): string {
  const ts = Date.now().toString(36);
  const rand = Math.random().toString(36).substring(2, 8);
  return `${ts}-${rand}`;
}

export async function POST(req: Request) {
  const body = await req.json();
  const { designerId, answers, surveyType, visitCount, isReturning, salonId } = body;

  const designer = getDesigner(designerId);
  if (!designer) {
    return NextResponse.json({ error: "Invalid designer" }, { status: 400 });
  }

  const consultationId = generateConsultationId();

  // 브리핑 카드 생성
  const briefing = generateBriefing(answers);

  // 구글 스프레드시트에 저장
  const enrichedAnswers = {
    ...answers,
    ...(visitCount !== undefined ? { visitCount: String(visitCount) } : {}),
    ...(isReturning !== undefined ? { isReturning: isReturning ? "true" : "false" } : {}),
  };
  await sendConsultationToSheets(
    `${designer.name} ${designer.title}`,
    enrichedAnswers,
    consultationId,
    surveyType,
    salonId || "acti"
  );

  return NextResponse.json({
    success: true,
    briefing,
    consultationId,
  });
}
