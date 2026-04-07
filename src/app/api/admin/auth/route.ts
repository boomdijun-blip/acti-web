import { NextRequest, NextResponse } from "next/server";
import { getWebhookUrl } from "@/lib/salons";

export async function GET(req: NextRequest) {
  const designer = req.nextUrl.searchParams.get("designer");
  const password = req.nextUrl.searchParams.get("password");
  const salonId = req.nextUrl.searchParams.get("salonId") || "acti";

  if (!designer || !password) {
    return NextResponse.json({ authenticated: false, error: "Missing parameters" }, { status: 400 });
  }

  const webhookUrl = getWebhookUrl(salonId);
  if (!webhookUrl) {
    console.error("[HAIO] webhookUrl 미설정 (salonId:", salonId, ")");
    return NextResponse.json({ authenticated: false, error: "Server misconfigured" }, { status: 500 });
  }

  try {
    const url = `${webhookUrl}?action=checkPassword&designer=${encodeURIComponent(designer)}&password=${encodeURIComponent(password)}`;
    const res = await fetch(url, { cache: "no-store", redirect: "follow" });
    const text = await res.text();

    let data: Record<string, unknown>;
    try {
      data = JSON.parse(text);
    } catch {
      // Apps Script HTML 리다이렉트 처리
      const match = text.match(/https:\/\/script\.googleusercontent\.com[^"']*/);
      if (match) {
        const redirectRes = await fetch(match[0], { cache: "no-store" });
        data = await redirectRes.json();
      } else {
        console.error("[HAIO] auth 응답 파싱 실패:", text.substring(0, 200));
        return NextResponse.json({ authenticated: false });
      }
    }

    const authenticated = data.authenticated === true || data.success === true;
    return NextResponse.json({ authenticated });
  } catch (e) {
    console.error("[HAIO] auth 요청 실패:", e);
    return NextResponse.json({ authenticated: false });
  }
}
