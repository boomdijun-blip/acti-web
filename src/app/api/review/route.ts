import { NextResponse } from "next/server";
import { getDesigner } from "@/lib/designers";
import { sendReviewToSheets } from "@/lib/sheets";

export async function POST(req: Request) {
  const body = await req.json();
  const { designerId, name, phoneLast4, satisfaction, matchScore, complaints, complaintDetail, revisit, feedback, consultationId, salonId } = body;

  const designer = getDesigner(designerId);
  if (!designer) {
    return NextResponse.json({ error: "Invalid designer" }, { status: 400 });
  }

  // 구글 스프레드시트에 저장
  await sendReviewToSheets(
    `${designer.name} ${designer.title}`,
    name || "이름 미입력",
    { phoneLast4, satisfaction, matchScore, complaints, complaintDetail, revisit, feedback },
    consultationId || undefined,
    salonId || "acti"
  );

  return NextResponse.json({ success: true });
}
