import nodemailer from "nodemailer";

// SMTP 설정이 없으면 Ethereal (테스트용 무료 이메일) 자동 사용
let transporterPromise: Promise<nodemailer.Transporter> | null = null;

async function getTransporter() {
  if (transporterPromise) return transporterPromise;

  transporterPromise = (async () => {
    if (process.env.SMTP_PASS) {
      // 실제 SMTP 설정이 있을 때
      return nodemailer.createTransport({
        host: process.env.SMTP_HOST || "smtp.gmail.com",
        port: Number(process.env.SMTP_PORT) || 587,
        secure: false,
        auth: {
          user: process.env.SMTP_USER,
          pass: process.env.SMTP_PASS,
        },
      });
    } else {
      // SMTP 미설정 → Ethereal 테스트 계정 자동 생성
      const testAccount = await nodemailer.createTestAccount();
      console.log("[ACTI] 테스트 이메일 계정 생성됨");
      console.log("[ACTI] 이메일 확인: https://ethereal.email/login");
      console.log("[ACTI] ID:", testAccount.user, "PW:", testAccount.pass);
      return nodemailer.createTransport({
        host: "smtp.ethereal.email",
        port: 587,
        secure: false,
        auth: {
          user: testAccount.user,
          pass: testAccount.pass,
        },
      });
    }
  })();

  return transporterPromise;
}

interface EmailPayload {
  to: string;
  subject: string;
  html: string;
}

export async function sendEmail({ to, subject, html }: EmailPayload) {
  try {
    const transporter = await getTransporter();
    const info = await transporter.sendMail({
      from: `"ACTI" <acti@test.com>`,
      to,
      subject,
      html,
    });

    // Ethereal 사용 시 미리보기 URL 출력
    const previewUrl = nodemailer.getTestMessageUrl(info);
    if (previewUrl) {
      console.log("[ACTI] 이메일 미리보기:", previewUrl);
    }
    console.log("[ACTI] 이메일 발송:", subject, "→", to);
  } catch (e) {
    console.error("[ACTI] 이메일 오류:", e);
  }
}

// 질문 ID → 한글 라벨 매핑
const questionLabels: Record<string, string> = {
  name: "이름",
  phone: "연락처",
  gender: "성별",
  ageGroup: "연령대",
  visitType: "방문 유형",
  channel: "유입 경로",
  lastVisit: "마지막 방문",
  returnReason: "재방문 이유",
  goal: "방문 목적",
  styleDesc: "원하는 스타일",
  worried: "어울림 걱정",
  priority: "우선순위",
  avoid: "피하고 싶은 스타일",
  budgetA: "예산",
  feeling: "원하는 느낌",
  discomfort: "현재 불편함",
  lifestyle: "라이프스타일",
  budgetB: "예산",
  timeB: "시간 여유",
  maintain: "손볼 부분",
  lastVisitC: "마지막 방문 시기",
  contentRef: "참고 컨텐츠",
  worriedD: "어울림 걱정",
  priorityD: "우선순위",
  lastVisitE: "마지막 방문 시기",
  changeOrMaintain: "변화/유지",
  restriction: "스타일 제약",
  hairType: "모질",
  currentLength: "현재 길이",
  colorHistory: "시술 이력",
  scalpIssue: "두피/모발 특이사항",
  stylingHabit: "스타일링 습관",
  visitCycle: "방문 주기",
  message: "전달 메시지",
  consent: "개인정보 동의",
};

export function buildConsultationEmail(
  designerName: string,
  customerName: string,
  answers: Record<string, string | string[]>
) {
  const rows = Object.entries(answers)
    .filter(([key]) => key !== "consent")
    .map(([key, val]) => {
      const label = questionLabels[key] || key;
      const value = Array.isArray(val) ? val.join(", ") : val;
      if (!value) return "";
      return `<tr>
        <td style="padding:10px 12px;color:#64748b;font-size:13px;border-bottom:1px solid #f1f5f9;white-space:nowrap;vertical-align:top">${label}</td>
        <td style="padding:10px 12px;font-size:14px;border-bottom:1px solid #f1f5f9;font-weight:500">${value}</td>
      </tr>`;
    })
    .filter(Boolean)
    .join("");

  return `
    <div style="max-width:480px;margin:0 auto;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif">
      <div style="background:linear-gradient(135deg,#0ea5e9,#38bdf8);padding:28px 24px;border-radius:16px 16px 0 0">
        <h1 style="color:white;margin:0;font-size:22px;font-weight:700">ACTI 새 상담 도착</h1>
        <p style="color:rgba(255,255,255,0.9);margin:10px 0 0;font-size:15px">${customerName}님 → ${designerName}</p>
        <p style="color:rgba(255,255,255,0.7);margin:4px 0 0;font-size:12px">${new Date().toLocaleString("ko-KR")}</p>
      </div>
      <div style="background:white;padding:4px 16px;border:1px solid #e2e8f0;border-top:0;border-radius:0 0 16px 16px">
        <table style="width:100%;border-collapse:collapse">${rows}</table>
      </div>
      <p style="text-align:center;color:#94a3b8;font-size:11px;margin-top:16px">ACTI 상담 시스템에서 자동 발송</p>
    </div>
  `;
}

export function buildReviewEmail(
  designerName: string,
  customerName: string,
  satisfaction: number,
  matchScore: number,
  revisit: string
) {
  return `
    <div style="max-width:480px;margin:0 auto;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif">
      <div style="background:linear-gradient(135deg,#8b5cf6,#a78bfa);padding:28px 24px;border-radius:16px 16px 0 0">
        <h1 style="color:white;margin:0;font-size:22px;font-weight:700">ACTI 고객 리뷰 도착</h1>
        <p style="color:rgba(255,255,255,0.9);margin:10px 0 0;font-size:15px">${customerName}님 → ${designerName}</p>
        <p style="color:rgba(255,255,255,0.7);margin:4px 0 0;font-size:12px">${new Date().toLocaleString("ko-KR")}</p>
      </div>
      <div style="background:white;padding:24px;border:1px solid #e2e8f0;border-top:0;border-radius:0 0 16px 16px">
        <div style="text-align:center">
          <div style="font-size:48px;margin-bottom:8px">${satisfaction >= 8 ? "😍" : satisfaction >= 5 ? "😊" : "😐"}</div>
          <div style="font-size:28px;font-weight:800;color:#1e293b">만족도 ${satisfaction}/10</div>
          <div style="color:#64748b;margin-top:4px;font-size:15px">기대 일치도 ${matchScore}/10</div>
          <div style="margin-top:16px;padding:10px 20px;background:#f1f5f9;border-radius:10px;display:inline-block;font-weight:600;color:#475569">${revisit}</div>
        </div>
      </div>
      <p style="text-align:center;color:#94a3b8;font-size:11px;margin-top:16px">ACTI 리뷰 시스템에서 자동 발송</p>
    </div>
  `;
}
