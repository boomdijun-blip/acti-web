import { NextResponse } from "next/server";
import { getDesigner } from "@/lib/designers";
import { getWebhookUrl } from "@/lib/salons";

async function sendToSheets(payload: Record<string, unknown>, salonId: string) {
  const sheetsUrl = getWebhookUrl(salonId);
  if (!sheetsUrl) return;
  await fetch(sheetsUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
}

export async function DELETE(req: Request) {
  const body = await req.json();
  const { designerId, rowIndex, salonId } = body;
  const designer = getDesigner(designerId);
  await sendToSheets({
    type: "deleteTreatment",
    designerName: designer ? `${designer.name} ${designer.title}` : designerId,
    rowIndex,
  }, salonId || "acti");
  return NextResponse.json({ success: true });
}

export async function POST(req: Request) {
  const body = await req.json();
  const { designerId, customerName, procedures, price, priceRange, memo, nextVisitWeeks, matchLevel, customerReaction, specialNote, rowIndex, salonId } = body;

  const designer = getDesigner(designerId);

  // 수정 모드 (rowIndex가 있으면)
  const type = rowIndex ? "updateTreatment" : "treatment";

  await sendToSheets({
    type,
    designerName: designer ? `${designer.name} ${designer.title}` : designerId,
    customerName: customerName || "이름 미입력",
    procedures,
    price,
    priceRange,
    memo,
    nextVisitWeeks,
    matchLevel,
    customerReaction,
    specialNote,
    rowIndex,
  }, salonId || "acti");

  return NextResponse.json({ success: true });
}
