import { getWebhookUrl } from "./salons";

async function postToSheets(data: Record<string, unknown>, webhookUrl: string) {
  if (!webhookUrl) {
    console.log("[HAIO] 스프레드시트 미연동 (webhookUrl 미설정)");
    return;
  }

  try {
    await fetch(webhookUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    console.log("[HAIO] 스프레드시트 전송 완료:", data.type);
  } catch (e) {
    console.error("[HAIO] 스프레드시트 전송 실패:", e);
  }
}

export async function sendConsultationToSheets(
  designerName: string,
  answers: Record<string, string | string[]>,
  consultationId?: string,
  surveyType?: string,
  salonId?: string
) {
  const webhookUrl = getWebhookUrl(salonId || "acti");
  await postToSheets({
    type: "consultation",
    designerName,
    answers,
    ...(consultationId ? { consultationId } : {}),
    ...(surveyType ? { surveyType } : {}),
  }, webhookUrl);
}

export async function sendTreatmentToSheets(
  designerName: string,
  customerName: string,
  data: Record<string, unknown>,
  salonId?: string
) {
  const webhookUrl = getWebhookUrl(salonId || "acti");
  await postToSheets({
    type: "treatment",
    designerName,
    customerName,
    ...data,
  }, webhookUrl);
}

export async function sendReviewToSheets(
  designerName: string,
  customerName: string,
  data: Record<string, unknown>,
  consultationId?: string,
  salonId?: string
) {
  const webhookUrl = getWebhookUrl(salonId || "acti");
  await postToSheets({
    type: "review",
    designerName,
    customerName,
    ...data,
    ...(consultationId ? { consultationId } : {}),
  }, webhookUrl);
}
