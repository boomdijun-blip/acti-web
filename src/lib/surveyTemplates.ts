import type { Question } from "./questions";

// ── 공통 질문 ──────────────────────────────────────────────
const commonQuestions: Question[] = [
  {
    id: "name",
    text: "성함을 알려주세요",
    subtext: "본명으로 적어주세요 (예: 김민수)",
    type: "text",
    required: true,
    nameInput: true,
  },
  {
    id: "phoneLast4",
    text: "전화번호 뒷자리 4자리",
    subtext: "다음 방문 때 찾아드릴 수 있어요",
    type: "text",
    required: true,
  },
  {
    id: "visitType",
    text: "처음 방문이신가요?",
    type: "single",
    required: true,
    options: [
      { value: "new", label: "네, 처음이에요", emoji: "👋" },
      { value: "return", label: "온 적 있어요", emoji: "😊" },
    ],
  },
  // channel은 visitType=new일 때만 표시 (conditional logic으로 처리)
  {
    id: "channel",
    text: "어떻게 알고 오셨어요?",
    type: "single",
    required: true,
    options: [
      { value: "instagram", label: "인스타그램", emoji: "📸" },
      { value: "youtube", label: "유튜브·틱톡", emoji: "🎬" },
      { value: "referral", label: "지인 소개", emoji: "💬" },
      { value: "naver", label: "네이버 검색", emoji: "🔍" },
      { value: "nearby", label: "근처라서", emoji: "📍" },
    ],
  },
];

// ── 공통 마무리 질문 ──────────────────────────────────────
const commonFinishQuestions: Question[] = [
  {
    id: "avoidStyle",
    text: "이건 절대 싫어요! 하는 거 있으면 알려주세요",
    subtext: "시술할 때 확실히 피할게요 🙏",
    type: "multi",
    required: true,
    options: [
      { value: "too_short", label: "너무 짧게 자르기", emoji: "✂️" },
      { value: "bleach", label: "탈색", emoji: "⚡" },
      { value: "tight_perm", label: "뽀글이 펌", emoji: "🌀" },
      { value: "too_bright", label: "너무 밝은 색", emoji: "🌟" },
      { value: "bangs_cut", label: "앞머리 자르기", emoji: "💇" },
      { value: "none", label: "특별히 없어요", emoji: "😊" },
    ],
  },
  {
    id: "hairType",
    text: "머리카락이 어떤 편인가요?",
    type: "single",
    required: true,
    options: [
      { value: "thin", label: "가늘고 적은 편", emoji: "🪶" },
      { value: "normal", label: "보통", emoji: "👌" },
      { value: "thick", label: "굵고 많은 편", emoji: "🦁" },
      { value: "curly", label: "곱슬끼 있어요", emoji: "🌀" },
    ],
  },
  {
    id: "recentTreatment",
    text: "최근 6개월 내 시술 이력은?",
    type: "multi",
    required: true,
    options: [
      { value: "none", label: "없어요", emoji: "🌿" },
      { value: "color", label: "염색", emoji: "🎨" },
      { value: "perm", label: "펌", emoji: "🌀" },
      { value: "bleach", label: "탈색", emoji: "⚡" },
      { value: "clinic", label: "클리닉", emoji: "💆" },
    ],
  },
  {
    id: "scalpIssue",
    text: "두피/모발 특이사항?",
    type: "multi",
    required: true,
    options: [
      { value: "none", label: "없어요", emoji: "👍" },
      { value: "sensitive", label: "두피 예민", emoji: "⚠️" },
      { value: "allergy", label: "약품 알레르기", emoji: "🚫" },
      { value: "hairloss", label: "탈모 걱정", emoji: "😥" },
      { value: "damage", label: "손상 심함", emoji: "💔" },
    ],
  },
  {
    id: "message",
    text: "디자이너에게 하고 싶은 말",
    subtext: "참고 사진, 고민, 뭐든 좋아요!",
    type: "text",
  },
  {
    id: "consent",
    text: "개인정보 수집·이용에 동의하시나요?",
    subtext: "수집항목: 이름, 모발 상태, 스타일 선호도\n수집목적: 미용 상담 및 맞춤 서비스 제공\n보유기간: 마지막 방문일로부터 1년",
    type: "single",
    required: true,
    options: [
      { value: "yes", label: "동의합니다", emoji: "✅" },
    ],
  },
];

// ── 펌 전문 질문 ──────────────────────────────────────────
const permSpecificQuestions: Question[] = [
  {
    id: "permService",
    text: "오늘 어떤 시술을 원하세요?",
    type: "single",
    required: true,
    options: [
      { value: "cut_perm", label: "커트 + 펌 (가장 인기!)", emoji: "✂️" },
      { value: "cut_only", label: "커트만", emoji: "✂️" },
      { value: "perm_only", label: "펌만 (기장 유지)", emoji: "🌀" },
      { value: "magic", label: "매직/셋팅", emoji: "✨" },
      { value: "other", label: "기타", emoji: "📝" },
    ],
  },
  // permStyle: permService에 perm 포함 시만 표시
  {
    id: "permStyle",
    text: "어떤 느낌의 펌을 원하세요?",
    type: "single",
    required: true,
    options: [
      { value: "natural_wave", label: "자연스러운 웨이브", emoji: "🌊" },
      { value: "volume", label: "볼륨감 있는 펌", emoji: "💨" },
      { value: "hippy", label: "히피펌/빌드펌 (강한 컬)", emoji: "🌀" },
      { value: "az", label: "애즈펌/가르마펌 (남성)", emoji: "💇" },
      { value: "setting", label: "셋팅펌/다운펌 (남성)", emoji: "✂️" },
      { value: "consult", label: "디자이너와 상담 후 결정", emoji: "💬" },
    ],
  },
  {
    id: "hairLength",
    text: "현재 머리 기장은?",
    type: "single",
    required: true,
    options: [
      { value: "very_short", label: "이마 중간 이상 (매우 짧음)", emoji: "✂️" },
      { value: "above_eyebrow", label: "눈썹 위", emoji: "💇" },
      { value: "eyebrow", label: "눈썹 정도", emoji: "💇" },
      { value: "below_eye", label: "눈썹 아래 ~ 눈", emoji: "🧑" },
      { value: "nose_lip", label: "코 ~ 입술", emoji: "🧑" },
      { value: "long", label: "입술 아래 (장발)", emoji: "🧔" },
    ],
  },
  {
    id: "permColor",
    text: "염색도 같이 하실 건가요?",
    subtext: "⚠️ 탈색은 펌과 동시 시술이 어려워요. 탈색을 원하시면 디자이너와 상담해주세요.",
    type: "single",
    required: true,
    options: [
      { value: "no", label: "아니요, 펌만!", emoji: "🚫" },
      { value: "tonedown", label: "톤다운 (어둡게)", emoji: "🌑" },
      { value: "soft_brown", label: "부드러운 염색 (브라운 계열)", emoji: "🟤" },
      { value: "consult", label: "네, 상담 후 결정할게요", emoji: "💬" },
    ],
  },
  {
    id: "gender",
    text: "성별",
    subtext: "시술 스타일 추천에 참고해요",
    type: "single",
    required: true,
    options: [
      { value: "male", label: "남성", emoji: "👨" },
      { value: "female", label: "여성", emoji: "👩" },
    ],
  },
  {
    id: "ageGroup",
    text: "연령대가 어떻게 되세요?",
    subtext: "맞춤 스타일 제안에 활용돼요",
    type: "single",
    required: true,
    options: [
      { value: "10s", label: "10대", emoji: "🎒" },
      { value: "20s", label: "20대", emoji: "🌱" },
      { value: "30s", label: "30대", emoji: "💼" },
      { value: "40s", label: "40대", emoji: "🏡" },
      { value: "50s", label: "50대 이상", emoji: "🌿" },
    ],
  },
];

// ── 탈&염색 전문 질문 ─────────────────────────────────────
const colorSpecificQuestions: Question[] = [
  {
    id: "colorService",
    text: "오늘 어떤 시술을 원하세요?",
    type: "single",
    required: true,
    options: [
      { value: "cut_color", label: "커트 + 염색", emoji: "✂️" },
      { value: "cut_bleach", label: "커트 + 탈색(블리치)", emoji: "✂️" },
      { value: "color_only", label: "염색만", emoji: "🎨" },
      { value: "bleach_only", label: "탈색만", emoji: "⚡" },
      { value: "bleach_color", label: "탈색 + 염색 (디자인 컬러)", emoji: "🎨" },
      { value: "cut_only", label: "커트만", emoji: "✂️" },
      { value: "other", label: "기타", emoji: "📝" },
    ],
  },
  // colorStyle: color/bleach 포함 시만 표시
  {
    id: "colorStyle",
    text: "어떤 색감을 원하세요?",
    type: "single",
    required: true,
    options: [
      { value: "tonedown", label: "톤다운 (어두운 계열)", emoji: "🌑" },
      { value: "light_brown", label: "밝은 브라운 계열", emoji: "🟤" },
      { value: "ash_gray", label: "애쉬/그레이 계열", emoji: "🩶" },
      { value: "pink_red", label: "핑크/레드 계열", emoji: "🩷" },
      { value: "vivid", label: "블루/그린 계열 (비비드)", emoji: "🔵" },
      { value: "blonde", label: "금발/하이톤", emoji: "🟡" },
      { value: "balayage", label: "발레아쥬/옴브레", emoji: "🌊" },
      { value: "consult", label: "디자이너와 상담 후 결정", emoji: "💬" },
    ],
  },
  {
    id: "bleachHistory",
    text: "현재 탈색 이력이 있으신가요?",
    subtext: "⚠️ 탈색 이력이 있으면 펌 시술이 어려울 수 있어요.",
    type: "single",
    required: true,
    options: [
      { value: "none", label: "없어요 (버진 헤어)", emoji: "🌿" },
      { value: "once", label: "1회 탈색", emoji: "⚡" },
      { value: "twice", label: "2~3회 탈색", emoji: "⚡" },
      { value: "many", label: "4회 이상 탈색", emoji: "⚡" },
      { value: "unknown", label: "잘 모르겠어요", emoji: "🤔" },
    ],
  },
  {
    id: "hairLength",
    text: "현재 머리 기장은?",
    type: "single",
    required: true,
    options: [
      { value: "very_short", label: "이마 중간 이상 (매우 짧음)", emoji: "✂️" },
      { value: "above_eyebrow", label: "눈썹 위", emoji: "💇" },
      { value: "eyebrow", label: "눈썹 정도", emoji: "💇" },
      { value: "below_eye", label: "눈썹 아래 ~ 눈", emoji: "🧑" },
      { value: "nose_lip", label: "코 ~ 입술", emoji: "🧑" },
      { value: "long", label: "입술 아래 (장발)", emoji: "🧔" },
    ],
  },
  {
    id: "gender",
    text: "성별",
    type: "single",
    required: true,
    options: [
      { value: "male", label: "남성", emoji: "👨" },
      { value: "female", label: "여성", emoji: "👩" },
    ],
  },
  {
    id: "ageGroup",
    text: "연령대가 어떻게 되세요?",
    subtext: "맞춤 스타일 제안에 활용돼요",
    type: "single",
    required: true,
    options: [
      { value: "10s", label: "10대", emoji: "🎒" },
      { value: "20s", label: "20대", emoji: "🌱" },
      { value: "30s", label: "30대", emoji: "💼" },
      { value: "40s", label: "40대", emoji: "🏡" },
      { value: "50s", label: "50대 이상", emoji: "🌿" },
    ],
  },
];

// ── 남성 전문 질문 ────────────────────────────────────────
const mensSpecificQuestions: Question[] = [
  {
    id: "mensService",
    text: "오늘 어떤 시술을 원하세요?",
    type: "single",
    required: true,
    options: [
      { value: "cut_only", label: "커트만", emoji: "✂️" },
      { value: "cut_downperm", label: "커트 + 다운펌/볼륨펌", emoji: "✂️" },
      { value: "cut_azperm", label: "커트 + 애즈펌/가르마펌", emoji: "✂️" },
      { value: "cut_setting", label: "커트 + 셋팅펌", emoji: "✂️" },
      { value: "cut_color", label: "커트 + 염색", emoji: "✂️" },
      { value: "eyebrow", label: "눈썹 정리 포함", emoji: "👁️" },
      { value: "other", label: "기타", emoji: "📝" },
    ],
  },
  {
    id: "mensStyle",
    text: "어떤 스타일을 원하세요?",
    type: "single",
    required: true,
    options: [
      { value: "clean", label: "깔끔하고 단정한 스타일", emoji: "👔" },
      { value: "natural", label: "자연스럽고 부드러운 스타일", emoji: "🌿" },
      { value: "trendy", label: "트렌디한 스타일", emoji: "🔥" },
      { value: "same", label: "이전과 비슷하게", emoji: "🔄" },
      { value: "consult", label: "디자이너와 상담 후 결정", emoji: "💬" },
    ],
  },
  {
    id: "mensLength",
    text: "현재 머리 기장은?",
    type: "single",
    required: true,
    options: [
      { value: "twoblock", label: "투블럭 정도 (짧음)", emoji: "✂️" },
      { value: "above_ear", label: "귀 위", emoji: "💇" },
      { value: "cover_ear", label: "귀 덮는 정도", emoji: "💇" },
      { value: "jaw", label: "턱선", emoji: "🧑" },
      { value: "below_jaw", label: "턱선 아래 (장발)", emoji: "🧔" },
    ],
  },
  {
    id: "bangsStyle",
    text: "앞머리 스타일은?",
    type: "single",
    required: true,
    options: [
      { value: "up", label: "이마 드러내기 (올림)", emoji: "⬆️" },
      { value: "part", label: "가르마", emoji: "↔️" },
      { value: "down", label: "내림 (뱅 스타일)", emoji: "⬇️" },
      { value: "any", label: "상관없어요", emoji: "🤷" },
    ],
  },
  {
    id: "ageGroup",
    text: "연령대가 어떻게 되세요?",
    subtext: "맞춤 스타일 제안에 활용돼요",
    type: "single",
    required: true,
    options: [
      { value: "10s", label: "10대", emoji: "🎒" },
      { value: "20s", label: "20대", emoji: "🌱" },
      { value: "30s", label: "30대", emoji: "💼" },
      { value: "40s", label: "40대", emoji: "🏡" },
      { value: "50s", label: "50대 이상", emoji: "🌿" },
    ],
  },
];

// ── 여성 전문 질문 ────────────────────────────────────────
const womensSpecificQuestions: Question[] = [
  {
    id: "womensService",
    text: "오늘 어떤 시술을 원하세요?",
    type: "single",
    required: true,
    options: [
      { value: "cut_only", label: "커트만", emoji: "✂️" },
      { value: "cut_perm", label: "커트 + 펌", emoji: "✂️" },
      { value: "cut_color", label: "커트 + 염색", emoji: "✂️" },
      { value: "cut_bleach", label: "커트 + 탈색(블리치)", emoji: "✂️" },
      { value: "perm_only", label: "펌만 (기장 유지)", emoji: "🌀" },
      { value: "color_only", label: "염색만", emoji: "🎨" },
      { value: "clinic", label: "클리닉/트리트먼트", emoji: "💆" },
      { value: "other", label: "기타", emoji: "📝" },
    ],
  },
  // womensPermStyle: perm 포함 시만 표시
  {
    id: "womensPermStyle",
    text: "어떤 느낌의 펌을 원하세요?",
    type: "single",
    required: true,
    options: [
      { value: "natural", label: "자연스러운 웨이브", emoji: "🌊" },
      { value: "volume", label: "볼륨감 있는 펌", emoji: "💨" },
      { value: "hippy", label: "히피펌/빌드펌", emoji: "🌀" },
      { value: "s_curl", label: "S컬/C컬", emoji: "💁" },
      { value: "consult", label: "디자이너와 상담 후 결정", emoji: "💬" },
    ],
  },
  // womensColorStyle: color/bleach 포함 시만 표시
  {
    id: "womensColorStyle",
    text: "어떤 색감을 원하세요?",
    type: "single",
    required: true,
    options: [
      { value: "tonedown", label: "톤다운 (어두운 계열)", emoji: "🌑" },
      { value: "light_brown", label: "밝은 브라운 계열", emoji: "🟤" },
      { value: "ash_gray", label: "애쉬/그레이 계열", emoji: "🩶" },
      { value: "pink_red", label: "핑크/레드 계열", emoji: "🩷" },
      { value: "vivid", label: "비비드 컬러", emoji: "🎨" },
      { value: "balayage", label: "발레아쥬/옴브레", emoji: "🌊" },
      { value: "consult", label: "디자이너와 상담 후 결정", emoji: "💬" },
    ],
  },
  {
    id: "womensLength",
    text: "현재 머리 기장은?",
    type: "single",
    required: true,
    options: [
      { value: "above_ear", label: "귀 위 (숏컷)", emoji: "✂️" },
      { value: "ear_jaw", label: "귀 ~ 턱선 (단발)", emoji: "💇" },
      { value: "jaw_shoulder", label: "턱선 ~ 어깨 (중단발)", emoji: "💁" },
      { value: "below_shoulder", label: "어깨 아래 (중장발)", emoji: "👩" },
      { value: "below_chest", label: "가슴 아래 (장발)", emoji: "👸" },
    ],
  },
  {
    id: "womensMood",
    text: "요즘 어떤 느낌이 끌리세요?",
    type: "single",
    required: true,
    options: [
      { value: "light", label: "가볍고 시원한", emoji: "🌊" },
      { value: "soft", label: "부드럽고 자연스러운", emoji: "🌸" },
      { value: "clean", label: "단정하고 깔끔한", emoji: "✂️" },
      { value: "bold", label: "확 달라 보이고 싶어요", emoji: "💫" },
    ],
  },
  {
    id: "ageGroup",
    text: "연령대가 어떻게 되세요?",
    subtext: "맞춤 스타일 제안에 활용돼요",
    type: "single",
    required: true,
    options: [
      { value: "10s", label: "10대", emoji: "🎒" },
      { value: "20s", label: "20대", emoji: "🌱" },
      { value: "30s", label: "30대", emoji: "💼" },
      { value: "40s", label: "40대", emoji: "🏡" },
      { value: "50s", label: "50대 이상", emoji: "🌿" },
    ],
  },
];

// ── 조건부 스킵 로직 ──────────────────────────────────────
function shouldSkip(questionId: string, answers: Record<string, string | string[]>): boolean {
  const getStr = (key: string): string => {
    const v = answers[key];
    return Array.isArray(v) ? v.join(",") : (v || "");
  };

  // 재방문이면 channel 스킵
  if (questionId === "channel" && getStr("visitType") === "return") return true;

  // permService에 perm 포함 안 되면 permStyle 스킵
  if (questionId === "permStyle") {
    const svc = getStr("permService");
    const hasPerm = svc.includes("perm") || svc === "magic";
    if (!hasPerm || svc === "cut_only") return true;
  }

  // colorService에 color/bleach 포함 안 되면 colorStyle 스킵
  if (questionId === "colorStyle") {
    const svc = getStr("colorService");
    if (svc === "cut_only" || svc === "other" || svc === "") return true;
  }

  // womensService에 perm 없으면 womensPermStyle 스킵
  if (questionId === "womensPermStyle") {
    const svc = getStr("womensService");
    const hasPerm = svc.includes("perm");
    if (!hasPerm) return true;
  }

  // womensService에 color/bleach 없으면 womensColorStyle 스킵
  if (questionId === "womensColorStyle") {
    const svc = getStr("womensService");
    const hasColor = svc.includes("color") || svc.includes("bleach");
    if (!hasColor) return true;
  }

  return false;
}

// ── 설문 타입별 질문 배열 반환 ────────────────────────────
export function getSurveyQuestions(
  type: string,
  answers: Record<string, string | string[]>
): Question[] {
  let specificQuestions: Question[];

  switch (type) {
    case "perm":
      specificQuestions = permSpecificQuestions;
      break;
    case "color":
      specificQuestions = colorSpecificQuestions;
      break;
    case "mens":
      specificQuestions = mensSpecificQuestions;
      break;
    case "womens":
      specificQuestions = womensSpecificQuestions;
      break;
    default:
      // "general" and unknown types: return null to signal use of flow system
      return [];
  }

  const allQuestions = [...commonQuestions, ...specificQuestions, ...commonFinishQuestions];
  return allQuestions.filter((q) => !shouldSkip(q.id, answers));
}

// 설문 타입이 specialty인지 확인
export function isSpecialtyType(type: string): boolean {
  return ["perm", "color", "mens", "womens"].includes(type);
}

// 총 예상 질문 수 (프로그레스 바용)
export function getEstimatedTotal(type: string): number {
  switch (type) {
    case "perm":
      return commonQuestions.length + permSpecificQuestions.length + commonFinishQuestions.length;
    case "color":
      return commonQuestions.length + colorSpecificQuestions.length + commonFinishQuestions.length;
    case "mens":
      return commonQuestions.length + mensSpecificQuestions.length + commonFinishQuestions.length;
    case "womens":
      return commonQuestions.length + womensSpecificQuestions.length + commonFinishQuestions.length;
    default:
      return 14;
  }
}
