import { NextRequest, NextResponse } from "next/server";
import { getWebhookUrl } from "@/lib/salons";

export async function POST(req: NextRequest) {
  const { designer, currentPassword, newPassword, salonId } = await req.json();

  if (!designer || !currentPassword || !newPassword) {
    return NextResponse.json({ success: false, error: "Missing parameters" }, { status: 400 });
  }

  if (!/^\d{4}$/.test(newPassword)) {
    return NextResponse.json({ success: false, error: "비밀번호는 4자리 숫자여야 합니다." }, { status: 400 });
  }

  const webhookUrl = getWebhookUrl(salonId || "acti");
  if (!webhookUrl) {
    return NextResponse.json({ success: false, error: "Server misconfigured" }, { status: 500 });
  }

  // 현재 비밀번호 확인
  try {
    const authUrl = `${webhookUrl}?action=checkPassword&designer=${encodeURIComponent(designer)}&password=${encodeURIComponent(currentPassword)}`;
    const authRes = await fetch(authUrl, { cache: "no-store", redirect: "follow" });
    const authText = await authRes.text();

    let authData: Record<string, unknown>;
    try {
      authData = JSON.parse(authText);
    } catch {
      const match = authText.match(/https:\/\/script\.googleusercontent\.com[^"']*/);
      if (match) {
        const redirectRes = await fetch(match[0], { cache: "no-store" });
        authData = await redirectRes.json();
      } else {
        return NextResponse.json({ success: false, error: "인증 오류" });
      }
    }

    const authenticated = authData.authenticated === true || authData.success === true;
    if (!authenticated) {
      return NextResponse.json({ success: false, error: "현재 비밀번호가 올바르지 않습니다." });
    }

    // 새 비밀번호 저장
    const setUrl = `${webhookUrl}?action=setPassword&designer=${encodeURIComponent(designer)}&password=${encodeURIComponent(newPassword)}`;
    const setRes = await fetch(setUrl, { cache: "no-store", redirect: "follow" });
    const setText = await setRes.text();

    let setData: Record<string, unknown>;
    try {
      setData = JSON.parse(setText);
    } catch {
      const match = setText.match(/https:\/\/script\.googleusercontent\.com[^"']*/);
      if (match) {
        const redirectRes = await fetch(match[0], { cache: "no-store" });
        setData = await redirectRes.json();
      } else {
        return NextResponse.json({ success: false, error: "저장 오류" });
      }
    }

    const saved = setData.success === true || setData.updated === true;
    if (saved) {
      return NextResponse.json({ success: true });
    } else {
      return NextResponse.json({ success: false, error: "비밀번호 저장에 실패했습니다." });
    }
  } catch (e) {
    console.error("[HAIO] setPassword 오류:", e);
    return NextResponse.json({ success: false, error: "서버 오류가 발생했습니다." });
  }
}
