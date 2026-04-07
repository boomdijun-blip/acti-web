import { NextRequest, NextResponse } from "next/server";
import { getWebhookUrl } from "@/lib/salons";

async function fetchFromSheets(url: string): Promise<Record<string, unknown>> {
  try {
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
      console.error("[HAIO] config 응답 파싱 실패:", text.substring(0, 200));
      return {};
    }
  } catch (e) {
    console.error("[HAIO] config 요청 실패:", e);
    return {};
  }
}

// GET: 디자이너의 질문 설정 읽기
export async function GET(req: NextRequest) {
  const designer = req.nextUrl.searchParams.get("designer");
  const salonId = req.nextUrl.searchParams.get("salonId") || "acti";

  if (!designer) {
    return NextResponse.json({ error: "Missing designer" }, { status: 400 });
  }

  const webhookUrl = getWebhookUrl(salonId);
  if (!webhookUrl) {
    return NextResponse.json({ config: null });
  }

  try {
    const data = await fetchFromSheets(
      `${webhookUrl}?action=getConfig&designer=${encodeURIComponent(designer)}`
    );
    return NextResponse.json({ config: data.config || null });
  } catch (e) {
    console.error("[HAIO] config GET 실패:", e);
    return NextResponse.json({ config: null });
  }
}

// POST: 디자이너의 질문 설정 저장
export async function POST(req: NextRequest) {
  try {
    const body = await req.json() as { designerName: string; config: Record<string, boolean>; salonId?: string };
    const { designerName, config, salonId } = body;
    if (!designerName || !config) {
      return NextResponse.json({ error: "Missing fields" }, { status: 400 });
    }

    const webhookUrl = getWebhookUrl(salonId || "acti");
    if (!webhookUrl) {
      return NextResponse.json({ success: false, error: "webhookUrl 미설정" });
    }

    await fetch(webhookUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: "saveConfig", designerName, config }),
    });

    return NextResponse.json({ success: true });
  } catch (e) {
    console.error("[HAIO] config POST 실패:", e);
    return NextResponse.json({ success: false, error: String(e) });
  }
}
