// 코드값 → 한글 변환 매핑

export const labels: Record<string, Record<string, string>> = {
  visitType: { new: "신규", return: "재방문" },
  lastVisit: { within1: "1개월 이내", "1to2": "1~2개월", "2to3": "2~3개월", "3to6": "3~6개월", over6: "6개월 이상" },
  lastSatisfaction: { satisfied: "만족", unsatisfied: "불만족" },
  returnReason: { designer: "디자이너", consultation: "상담", result: "시술 결과", durability: "유지력", convenience: "편의성", other: "기타" },
  currentState: { good: "양호", slight: "조금 불편", bad: "많이 불편" },
  discomfort1m: { none: "없음", styling: "손질 어려움", shape: "스타일 무너짐", volume: "컬/볼륨 유지 안됨", color: "색 빠짐", other: "기타" },
  discomfortMid: { none: "없음", styling: "손질 어려움", shape: "스타일 무너짐", volume: "컬/볼륨 유지 안됨", color: "색 빠짐", grown: "많이 자람" },
  unhappyReason: { styling_hard: "손질 어려움", shape_lost: "스타일 무너짐", volume_lost: "컬/볼륨 안 살음", color_faded: "색 빠짐", too_short: "너무 짧게 자름", not_expected: "기대와 다름", other: "기타" },
  todayGoal1mHappy: { same: "같은 시술", similar: "비슷하게+약간 변화", change: "다른 스타일", consult: "상담 후 결정" },
  todayGoal1mUnhappy: { fix: "지난 시술 수정", different: "다른 스타일", consult: "상담 후 결정" },
  todayGoalMid: { maintain: "유지", fix: "수정", change: "변경", consult: "상담 후 결정" },
  todayGoal36: { maintain: "유지/정돈", change: "변화", consult: "상담 후 결정" },
  todayGoalOver6: { maintain: "이전처럼", change: "다르게", consult: "상담 후 결정", trim: "정돈만" },
  returnReason36: { designer: "디자이너", result: "이전 결과", convenience: "편의성", try_again: "다시 해보고 싶어서" },
  longAbsenceReason: { abroad: "해외/출장", far: "거리 멀어서", busy: "바빠서", booking: "예약 어려움", other_salon: "다른 곳 다녀봄", no_need: "필요 없었음", other: "기타" },
  lastMemory: { good: "좋았던 기억", normal: "보통", bad: "아쉬웠음", forgot: "기억 안 남" },
  channel: { instagram: "인스타그램", youtube: "유튜브·틱톡", referral: "지인 소개", naver: "네이버 검색", nearby: "근처" },
  goal: { have_style: "스타일 확정", want_change: "변화 탐색", saw_content: "컨텐츠 참고", just_time: "관리 시기", consult: "상담 후 결정" },
  worried: { yes: "걱정됨", no: "확신 있음" },
  worriedContent: { yes: "걱정됨", no: "확신 있음" },
  priority: { easy_care: "관리 편하게", mood: "분위기 변화", work_safe: "직장 무난", impact: "확 변화" },
  feeling: { light: "가볍고 시원한", soft: "부드럽고 자연스러운", clean: "단정하고 깔끔한", bold: "확 달라 보이게" },
  discomfortNew: { heavy: "무거움", hard: "손질 어려움", boring: "지루함", damage: "손상 심함", none: "없음" },
  changeOrNot: { change: "변화 원함", trim: "정돈만", trust: "맡김" },
  consultHint: { cut: "커트", color: "염색", perm: "펌", total: "전체", none: "미정" },
  gender: { male: "남성", female: "여성" },
  hairLength: {
    m_very_short: "매우 짧음(이마중간)", m_short: "눈썹 위", m_eyebrow: "눈썹", m_eye: "눈썹~눈", m_nose: "코~입술", m_long: "장발",
    f_very_short: "숏컷(귀 위)", f_short: "단발(귀~턱)", f_medium: "중단발(턱~어깨)", f_long: "긴머리(어깨~가슴)", f_very_long: "매우 김(가슴 아래)",
  },
  hairType: { thin: "가늘고 적음", normal: "보통", thick: "굵고 많음", curly: "곱슬" },
  recentTreatment: { none: "없음", color: "염색", perm: "펌", bleach: "탈색", clinic: "클리닉" },
  scalpIssue: { none: "없음", sensitive: "두피 예민", allergy: "약품 알레르기", hairloss: "탈모 걱정", damage: "손상 심함" },
  restriction: { none: "없음", formal: "단정해야 함", active: "관리 편해야 함" },
  maintainWhat: { length: "길이 다듬기", condition: "상태 관리", color: "염색", overall: "전체 정돈" },
};

export function toKorean(key: string, value: string): string {
  if (!value) return "";
  // 쉼표로 구분된 복수 값 처리
  if (value.includes(",")) {
    return value.split(",").map(v => toKorean(key, v.trim())).join(", ");
  }
  return labels[key]?.[value] || value;
}

// 스프레드시트 헤더 기반 답변을 한글로 변환
export function translateAnswers(answers: Record<string, string>): Record<string, string> {
  const result: Record<string, string> = {};
  // 스프레드시트 헤더 → 질문 ID 매핑
  const headerToId: Record<string, string> = {
    "방문유형": "visitType",
    "마지막방문시점": "lastVisit",
    "지난만족도": "lastSatisfaction",
    "재방문이유": "returnReason",
    "현재상태": "currentState",
    "불편요소": "discomfort1m",
    "오늘방향": "todayGoalMid",
    "유입경로": "channel",
    "목적": "goal",
    "어울림걱정": "worried",
    "우선순위": "priority",
    "원하는느낌": "feeling",
    "현재불편함": "discomfortNew",
    "변화여부": "changeOrNot",
    "머리길이": "hairLength",
    "모질": "hairType",
    "시술이력": "recentTreatment",
    "두피특이사항": "scalpIssue",
    "스타일제약": "restriction",
    "유지항목": "maintainWhat",
    "성별": "gender",
  };

  for (const [header, value] of Object.entries(answers)) {
    if (!value || header.startsWith("_")) continue;
    const id = headerToId[header];
    result[header] = id ? toKorean(id, value) : value;
  }
  return result;
}
