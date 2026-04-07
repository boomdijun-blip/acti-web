interface BriefingCard {
  customerType: string;
  coreNeed: string;
  concern: string;
  recommendation: string;
  tags: string[];
}

export function generateBriefing(answers: Record<string, string | string[]>): BriefingCard {
  const visitType = answers.visitType as string;
  const goal = answers.goal as string;
  const gender = answers.gender as string;
  const ageGroup = answers.ageGroup as string;

  // 고객 유형
  let customerType = visitType === "new" ? "신규 고객" : "재방문 고객";
  if (gender) customerType += ` · ${genderLabel(gender)}`;
  if (ageGroup) customerType += ` · ${ageGroupLabel(ageGroup)}`;
  if (answers.channel) customerType += ` (${channelLabel(answers.channel as string)})`;
  if (answers.returnReason) customerType += ` (${returnReasonLabel(answers.returnReason as string)})`;

  // 핵심 니즈
  const coreNeed = goalToNeed(goal, answers);

  // 우려 요소
  const concern = detectConcern(answers);

  // 추천 방향
  const recommendation = buildRecommendation(goal, answers);

  // 태그
  const tags = buildTags(answers);

  return { customerType, coreNeed, concern, recommendation, tags };
}

function genderLabel(g: string) {
  return { female: "여성", male: "남성", other: "기타" }[g] || g;
}

function ageGroupLabel(a: string) {
  return { "10s": "10대", "20s": "20대", "30s": "30대", "40s": "40대", "50s": "50대+" }[a] || a;
}

function channelLabel(ch: string) {
  return { instagram: "인스타그램", youtube: "유튜브·틱톡", referral: "지인 소개", naver: "네이버 검색", nearby: "근처 거주" }[ch] || ch;
}

function returnReasonLabel(r: string) {
  return { satisfied: "이전 결과 만족", designer: "디자이너 선호", convenient: "위치 편의", price: "가격 합리적", habit: "습관적 방문" }[r] || r;
}

function goalToNeed(goal: string, answers: Record<string, string | string[]>): string {
  switch (goal) {
    case "A": {
      const priority = answers.priority as string;
      const map: Record<string, string> = { easy: "관리 편한 스타일", vibe: "분위기 변화", work: "직장 무난한 스타일", impact: "임팩트 있는 변화" };
      return `원하는 스타일 확정 — ${map[priority] || "스타일 변화"} 우선`;
    }
    case "B": {
      const feeling = answers.feeling as string;
      const map: Record<string, string> = { light: "가볍고 시원한 느낌", soft: "부드럽고 여성스러운 느낌", clean: "단정하고 깔끔한 느낌", bold: "확 달라 보이고 싶음" };
      return `방향 탐색 중 — ${map[feeling] || "변화"} 선호`;
    }
    case "C": return "현재 스타일 유지 — 정돈 및 관리";
    case "D": return "디자이너 컨텐츠 보고 방문 — 특정 스타일 원함";
    case "E": {
      const change = answers.changeOrMaintain as string;
      if (change === "change") return "시기가 되어 방문 — 변화 원함";
      if (change === "trust") return "시기가 되어 방문 — 디자이너 재량 맡김";
      return "시기가 되어 방문 — 간단한 정돈";
    }
    default: return "스타일 상담 필요";
  }
}

function detectConcern(answers: Record<string, string | string[]>): string {
  const concerns: string[] = [];

  if (answers.worried === "yes" || answers.worriedD === "yes") concerns.push("어울림에 대한 걱정 있음");
  if (answers.restriction === "formal") concerns.push("직장/학교 규정 — 단정해야 함");
  if (answers.restriction === "active") concerns.push("활동적 — 관리 편해야 함");

  const hairType = answers.hairType as string;
  if (hairType === "curly") concerns.push("곱슬 모질 — 시술 시 고려");
  if (hairType === "thin") concerns.push("가는 모발 — 볼륨감 고려");
  if (hairType === "thick") concerns.push("굵고 많은 모발");

  if (answers.avoid) concerns.push(`피할 스타일: ${answers.avoid}`);
  if (answers.discomfort === "hard") concerns.push("현재 손질 어려움 호소");
  if (answers.discomfort === "damage") concerns.push("모발 손상 심함");

  // 두피/모발 이슈
  const scalp = answers.scalpIssue;
  if (Array.isArray(scalp) && !scalp.includes("none")) {
    const labels: Record<string, string> = { sensitive: "두피 예민", allergy: "약품 알레르기", dandruff: "비듬/가려움", hairloss: "탈모 걱정", damage: "손상 심함" };
    const issues = scalp.map(s => labels[s] || s).join(", ");
    concerns.push(`⚠️ ${issues}`);
  }

  // 시술 이력
  const history = answers.colorHistory;
  if (Array.isArray(history) && history.includes("bleach")) concerns.push("최근 탈색 이력 — 시술 제한 확인");

  return concerns.length > 0 ? concerns.join(" / ") : "특별한 우려 없음";
}

function buildRecommendation(goal: string, answers: Record<string, string | string[]>): string {
  const parts: string[] = [];

  if (goal === "A" && answers.styleDesc) parts.push(`고객 희망: "${answers.styleDesc}"`);
  if (goal === "D" && answers.contentRef) parts.push(`참고 컨텐츠: "${answers.contentRef}"`);

  if (goal === "B") {
    const lifestyle = answers.lifestyle as string;
    if (lifestyle === "newstart") parts.push("새로운 시작에 맞는 이미지 변화 제안");
    if (lifestyle === "special") parts.push("특별한 날에 맞는 스타일링 제안");
  }
  if (goal === "C") {
    const maintain = answers.maintain;
    if (Array.isArray(maintain)) {
      const labels: Record<string, string> = { length: "길이 다듬기", condition: "모발 상태 관리", color: "염색", overall: "전체 정돈" };
      parts.push(`요청: ${maintain.map(m => labels[m] || m).join(", ")}`);
    }
  }

  // 예산 정보
  const budget = (answers.budgetA || answers.budgetB) as string;
  if (budget) {
    const budgetLabels: Record<string, string> = { under5: "5만원 이하", "5to10": "5~10만원", "10to20": "10~20만원", over20: "20만원+", any: "예산 무관" };
    parts.push(`예산: ${budgetLabels[budget] || budget}`);
  }

  // 시간 여유
  const time = answers.timeB as string;
  if (time) {
    const timeLabels: Record<string, string> = { "1h": "1시간 이내", "2h": "1~2시간", "3h": "2~3시간", any: "시간 무관" };
    parts.push(`시간: ${timeLabels[time] || time}`);
  }

  // 스타일링 습관
  const styling = answers.stylingHabit as string;
  if (styling === "nothing") parts.push("스타일링 거의 안 함 — 자연스러운 스타일 추천");
  if (styling === "daily") parts.push("매일 스타일링 — 다양한 연출 가능");

  // 현재 길이
  const length = answers.currentLength as string;
  if (length) {
    const lengthLabels: Record<string, string> = { veryshort: "숏컷", short: "단발", medium: "중단발", long: "긴머리" };
    parts.push(`현재: ${lengthLabels[length] || length}`);
  }

  if (answers.message) parts.push(`메시지: "${answers.message}"`);

  return parts.length > 0 ? parts.join(" | ") : "상담 시 고객과 방향 조율 필요";
}

function buildTags(answers: Record<string, string | string[]>): string[] {
  const tags: string[] = [];

  if (answers.visitType === "new") tags.push("신규");
  if (answers.visitType === "return") tags.push("재방문");

  const goalTags: Record<string, string> = { A: "스타일확정", B: "탐색중", C: "유지", D: "컨텐츠참고", E: "관리시기" };
  if (answers.goal) tags.push(goalTags[answers.goal as string] || "");

  if (answers.gender) tags.push(genderLabel(answers.gender as string));
  if (answers.ageGroup) tags.push(ageGroupLabel(answers.ageGroup as string));

  const hairTags: Record<string, string> = { thin: "가는모발", thick: "굵은모발", curly: "곱슬" };
  if (answers.hairType && answers.hairType !== "normal") tags.push(hairTags[answers.hairType as string] || "");

  const scalp = answers.scalpIssue;
  if (Array.isArray(scalp) && scalp.includes("sensitive")) tags.push("두피예민");
  if (Array.isArray(scalp) && scalp.includes("allergy")) tags.push("알레르기주의");

  return tags.filter(Boolean);
}
