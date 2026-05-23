export interface Question {
  id: string;
  text: string;
  subtext?: string;
  type: "single" | "multi" | "text";
  options?: { value: string; label: string; emoji?: string }[];
  required?: boolean;
  isAiGenerated?: boolean;
  // 본명 입력 전용 UI (성+이름 분리). type="text"일 때 적용.
  // 저장 시 answers[id]에는 "성+이름" 합친 문자열이 들어가고,
  // 추가로 answers.lastName, answers.firstName도 저장됨.
  nameInput?: boolean;
  pairedQuestion?: {
    id: string;
    text: string;
    subtext?: string;
    placeholder?: string;
    inputMode?: "numeric" | "text";
    maxLength?: number;
    required?: boolean;
    pattern?: RegExp;
  };
}

export interface QuestionFlow {
  id: string;
  title: string;
  subtitle?: string;
  questions: Question[];
  next?: string;
}

// ══════════════════════════════════════════════════════════
// STEP 1: 진입
// ══════════════════════════════════════════════════════════
export const entryFlow: QuestionFlow = {
  id: "entry",
  title: "안녕하세요",
  subtitle: "방문 전 간단한 질문이에요",
  questions: [
    {
      id: "name",
      text: "성함을 알려주세요",
      subtext: "본명으로 적어주세요 (예: 김민수)",
      type: "text",
      required: true,
      nameInput: true,
      pairedQuestion: {
        id: "phoneLast4",
        text: "전화번호 뒷자리 4자리",
        subtext: "다음 방문 때 찾아드릴 수 있어요",
        placeholder: "예: 1234",
        inputMode: "numeric",
        maxLength: 4,
        required: true,
        pattern: /^\d{4}$/,
      },
    },
    {
      id: "visitType",
      text: "이전에 방문하신 적 있으세요?",
      type: "single",
      required: true,
      options: [
        { value: "new", label: "네, 처음이에요", emoji: "👋" },
        { value: "return", label: "온 적 있어요", emoji: "😊" },
      ],
    },
  ],
};

// ══════════════════════════════════════════════════════════
// 재방문: 마지막 방문 시점
// ══════════════════════════════════════════════════════════
export const returnWhenFlow: QuestionFlow = {
  id: "returnWhen",
  title: "다시 찾아주셨군요!",
  questions: [
    {
      id: "lastVisit",
      text: "마지막 방문이 얼마나 됐나요?",
      type: "single",
      required: true,
      options: [
        { value: "within1", label: "1개월 이내", emoji: "📅" },
        { value: "1to2", label: "1~2개월", emoji: "📅" },
        { value: "2to3", label: "2~3개월", emoji: "📅" },
        { value: "3to6", label: "3~6개월", emoji: "📅" },
        { value: "over6", label: "6개월 이상", emoji: "📅" },
      ],
    },
  ],
};

// ══════════════════════════════════════════════════════════
// 재방문 1개월 이내: 초간단 (만족도 → 분기)
// ══════════════════════════════════════════════════════════
export const return1mSatFlow: QuestionFlow = {
  id: "return1mSat",
  title: "지난 시술",
  questions: [
    {
      id: "lastSatisfaction",
      text: "지난 시술은 만족하셨나요?",
      type: "single",
      required: true,
      options: [
        { value: "satisfied", label: "네, 만족했어요", emoji: "😊" },
        { value: "unsatisfied", label: "아쉬운 점이 있었어요", emoji: "😕" },
      ],
    },
  ],
};

// 1개월 이내 + 만족 → 간단 질문
export const return1mHappyFlow: QuestionFlow = {
  id: "return1mHappy",
  title: "오늘은요?",
  questions: [
    {
      id: "todayGoal1mHappy",
      text: "오늘은 어떻게 할까요?",
      type: "single",
      required: true,
      options: [
        { value: "same", label: "같은 시술로 해주세요", emoji: "🔄" },
        { value: "similar", label: "비슷하게 하되 조금 다르게", emoji: "✨" },
        { value: "change", label: "다른 스타일 해보고 싶어요", emoji: "💫" },
        { value: "consult", label: "상담 후 결정할게요", emoji: "💬" },
      ],
    },
  ],
  next: "commonFinish",
};

// 1개월 이내 + 불만족 → 불편함 질문
export const return1mUnhappyFlow: QuestionFlow = {
  id: "return1mUnhappy",
  title: "아쉬웠군요",
  subtitle: "어떤 점이 불편하셨는지 알려주세요",
  questions: [
    {
      id: "unhappyReason",
      text: "어떤 점이 아쉬웠나요?",
      type: "multi",
      required: true,
      options: [
        { value: "styling_hard", label: "손질이 어려웠어요", emoji: "😤" },
        { value: "shape_lost", label: "스타일이 금방 무너졌어요", emoji: "📉" },
        { value: "volume_lost", label: "컬/볼륨이 안 살아요", emoji: "🌀" },
        { value: "color_faded", label: "색이 빨리 빠졌어요", emoji: "🎨" },
        { value: "too_short", label: "너무 짧게 잘렸어요", emoji: "✂️" },
        { value: "not_expected", label: "기대한 것과 달랐어요", emoji: "😞" },
        { value: "other", label: "기타", emoji: "📝" },
      ],
    },
    {
      id: "todayGoal1mUnhappy",
      text: "오늘은 어떻게 할까요?",
      type: "single",
      required: true,
      options: [
        { value: "fix", label: "지난 시술을 수정해주세요", emoji: "🔧" },
        { value: "different", label: "다른 스타일로 바꿀래요", emoji: "✨" },
        { value: "consult", label: "상담 후 결정할게요", emoji: "💬" },
      ],
    },
  ],
  next: "commonFinish",
};

// ══════════════════════════════════════════════════════════
// 재방문 1~3개월: 중간 깊이
// ══════════════════════════════════════════════════════════
export const return1to3mFlow: QuestionFlow = {
  id: "return1to3m",
  title: "현재 상태",
  questions: [
    {
      id: "currentState",
      text: "현재 머리 상태는 어때요?",
      type: "single",
      required: true,
      options: [
        { value: "good", label: "아직 괜찮아요", emoji: "👍" },
        { value: "slight", label: "조금 불편해요", emoji: "😕" },
        { value: "bad", label: "많이 불편해요", emoji: "😣" },
      ],
    },
    {
      id: "discomfortMid",
      text: "불편한 점이 있다면?",
      type: "single",
      required: true,
      options: [
        { value: "none", label: "없어요", emoji: "😊" },
        { value: "styling", label: "손질이 어려워요", emoji: "😤" },
        { value: "shape", label: "스타일이 무너졌어요", emoji: "📉" },
        { value: "volume", label: "컬/볼륨 유지 안 돼요", emoji: "🌀" },
        { value: "color", label: "색이 빠졌어요", emoji: "🎨" },
        { value: "grown", label: "머리가 많이 자랐어요", emoji: "📏" },
      ],
    },
    {
      id: "returnReason",
      text: "다시 방문한 가장 큰 이유는?",
      type: "single",
      required: true,
      options: [
        { value: "designer", label: "디자이너가 좋아서", emoji: "💇" },
        { value: "result", label: "시술 결과가 좋아서", emoji: "✨" },
        { value: "consultation", label: "상담이 좋아서", emoji: "💬" },
        { value: "durability", label: "유지력이 좋아서", emoji: "💪" },
        { value: "convenience", label: "위치/편의성", emoji: "📍" },
      ],
    },
    {
      id: "todayGoalMid",
      text: "오늘은 어떻게 할까요?",
      type: "single",
      required: true,
      options: [
        { value: "maintain", label: "유지해주세요", emoji: "✂️" },
        { value: "fix", label: "수정이 필요해요", emoji: "🔧" },
        { value: "change", label: "다르게 바꾸고 싶어요", emoji: "✨" },
        { value: "consult", label: "상담 후 결정할게요", emoji: "💬" },
      ],
    },
  ],
  next: "commonFinish",
};

// ══════════════════════════════════════════════════════════
// 재방문 3~6개월: 깊은 질문 (신규에 가까움)
// ══════════════════════════════════════════════════════════
export const return3to6mFlow: QuestionFlow = {
  id: "return3to6m",
  title: "오랜만이에요",
  questions: [
    {
      id: "returnReason36",
      text: "다시 방문한 이유는?",
      type: "single",
      required: true,
      options: [
        { value: "designer", label: "디자이너가 좋아서", emoji: "💇" },
        { value: "result", label: "이전 결과가 좋아서", emoji: "✨" },
        { value: "convenience", label: "위치/편의성", emoji: "📍" },
        { value: "try_again", label: "다시 해보고 싶어서", emoji: "🔄" },
      ],
    },
    {
      id: "todayGoal36",
      text: "오늘은 어떻게 할까요?",
      type: "single",
      required: true,
      options: [
        { value: "maintain", label: "유지/정돈", emoji: "✂️" },
        { value: "change", label: "변화를 주고 싶어요", emoji: "✨" },
        { value: "consult", label: "상담 후 결정할게요", emoji: "💬" },
      ],
    },
  ],
  next: "genderLength",
};

// ══════════════════════════════════════════════════════════
// 재방문 6개월 이상: 오래간만
// ══════════════════════════════════════════════════════════
export const returnOver6mFlow: QuestionFlow = {
  id: "returnOver6m",
  title: "오랜만이에요!",
  subtitle: "다시 찾아주셔서 정말 감사해요",
  questions: [
    {
      id: "longAbsenceReason",
      text: "오랜만에 방문하신 이유가 있으세요?",
      type: "single",
      required: true,
      options: [
        { value: "abroad", label: "해외/출장 다녀왔어요", emoji: "✈️" },
        { value: "far", label: "거리가 멀어서 못 왔어요", emoji: "🚗" },
        { value: "busy", label: "바빠서 못 왔어요", emoji: "⏰" },
        { value: "booking", label: "예약이 어려웠어요", emoji: "📅" },
        { value: "other_salon", label: "다른 곳 다녀봤어요", emoji: "💇" },
        { value: "no_need", label: "그동안 필요 없었어요", emoji: "😌" },
        { value: "other", label: "기타", emoji: "📝" },
      ],
    },
    {
      id: "lastMemory",
      text: "지난 시술 기억나세요?",
      type: "single",
      required: true,
      options: [
        { value: "good", label: "네, 좋았던 기억이에요", emoji: "😊" },
        { value: "normal", label: "보통이었어요", emoji: "😐" },
        { value: "bad", label: "아쉬웠어요", emoji: "😕" },
        { value: "forgot", label: "잘 기억 안 나요", emoji: "🤔" },
      ],
    },
    {
      id: "todayGoalOver6",
      text: "오늘은 어떻게 하고 싶으세요?",
      type: "single",
      required: true,
      options: [
        { value: "maintain", label: "이전처럼 해주세요", emoji: "🔄" },
        { value: "change", label: "이번엔 다르게 해보고 싶어요", emoji: "✨" },
        { value: "consult", label: "상담 후 결정할게요", emoji: "💬" },
        { value: "trim", label: "우선 정돈만 해주세요", emoji: "✂️" },
      ],
    },
  ],
  next: "genderLength",
};

// ══════════════════════════════════════════════════════════
// 신규: 유입 경로
// ══════════════════════════════════════════════════════════
export const newChannelFlow: QuestionFlow = {
  id: "newChannel",
  title: "유입 경로",
  questions: [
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
  ],
  next: "newGoal",
};

// ══════════════════════════════════════════════════════════
// 신규: 오늘의 목적
// ══════════════════════════════════════════════════════════
export const newGoalFlow: QuestionFlow = {
  id: "newGoal",
  title: "오늘의 목적",
  questions: [
    {
      id: "goal",
      text: "오늘 어떤 시술을 생각하고 계세요?",
      type: "single",
      required: true,
      options: [
        { value: "have_style", label: "하고 싶은 스타일이 있어요", emoji: "💇" },
        { value: "want_change", label: "변화 주고 싶은데 모르겠어요", emoji: "🤔" },
        { value: "saw_content", label: "컨텐츠 보고 왔어요", emoji: "📱" },
        { value: "just_time", label: "때가 된 것 같아서", emoji: "⏰" },
        { value: "consult", label: "상담 후 결정할게요", emoji: "💬" },
      ],
    },
  ],
};

// 신규 A: 하고 싶은 스타일
export const newStyleFlow: QuestionFlow = {
  id: "newStyle",
  title: "원하는 스타일",
  questions: [
    {
      id: "styleDesc",
      text: "원하는 스타일을 설명해주세요",
      subtext: "사진 링크나 느낌을 자유롭게 적어주세요",
      type: "text",
    },
    {
      id: "worried",
      text: "이 스타일이 어울릴지 걱정되세요?",
      type: "single",
      required: true,
      options: [
        { value: "yes", label: "네, 걱정돼요", emoji: "😟" },
        { value: "no", label: "확신 있어요", emoji: "😎" },
      ],
    },
    {
      id: "priority",
      text: "오늘 가장 중요한 건?",
      type: "single",
      required: true,
      options: [
        { value: "easy_care", label: "관리 편하게", emoji: "🧘" },
        { value: "mood", label: "분위기 변화", emoji: "🌟" },
        { value: "work_safe", label: "직장에서 무난하게", emoji: "👔" },
        { value: "impact", label: "확 바꾸고 싶어요", emoji: "🔥" },
      ],
    },
  ],
  next: "genderLength",
};

// 신규 B: 변화 원하지만 모름
export const newExploreFlow: QuestionFlow = {
  id: "newExplore",
  title: "변화 탐색",
  subtitle: "함께 찾아봐요!",
  questions: [
    {
      id: "feeling",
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
      id: "discomfortNew",
      text: "지금 가장 불편한 건?",
      type: "single",
      required: true,
      options: [
        { value: "heavy", label: "무거운 느낌", emoji: "😩" },
        { value: "hard", label: "손질 어려움", emoji: "😤" },
        { value: "boring", label: "지루해요", emoji: "😑" },
        { value: "damage", label: "손상 심해요", emoji: "😰" },
        { value: "none", label: "특별히 없어요", emoji: "😌" },
      ],
    },
  ],
  next: "genderLength",
};

// 신규 C: 컨텐츠 참고
export const newContentFlow: QuestionFlow = {
  id: "newContent",
  title: "컨텐츠 참고",
  questions: [
    {
      id: "contentRef",
      text: "마음에 든 스타일을 알려주세요",
      subtext: "링크나 설명을 적어주세요",
      type: "text",
      required: true,
    },
    {
      id: "worriedContent",
      text: "나한테 잘 될지 걱정되세요?",
      type: "single",
      required: true,
      options: [
        { value: "yes", label: "네, 걱정돼요", emoji: "😟" },
        { value: "no", label: "확신 있어요", emoji: "😎" },
      ],
    },
  ],
  next: "genderLength",
};

// 신규 D: 때가 됨
export const newJustTimeFlow: QuestionFlow = {
  id: "newJustTime",
  title: "관리 시기",
  questions: [
    {
      id: "changeOrNot",
      text: "달라 보이고 싶으세요?",
      type: "single",
      required: true,
      options: [
        { value: "change", label: "좀 달라 보이고 싶어요", emoji: "✨" },
        { value: "trim", label: "정돈만 해주세요", emoji: "✂️" },
        { value: "trust", label: "맡길게요", emoji: "🙏" },
      ],
    },
  ],
  next: "genderLength",
};

// 신규 E: 상담 후 결정 → 바로 모발 정보로
export const newConsultFlow: QuestionFlow = {
  id: "newConsult",
  title: "상담 예정",
  subtitle: "디자이너와 상담 후 결정하시는군요!",
  questions: [
    {
      id: "consultHint",
      text: "혹시 관심 있는 방향이 있으세요?",
      type: "single",
      required: true,
      options: [
        { value: "cut", label: "커트", emoji: "✂️" },
        { value: "color", label: "염색", emoji: "🎨" },
        { value: "perm", label: "펌", emoji: "🌀" },
        { value: "total", label: "전체적으로", emoji: "💇" },
        { value: "none", label: "아직 모르겠어요", emoji: "🤷" },
      ],
    },
  ],
  next: "genderLength",
};

// ══════════════════════════════════════════════════════════
// 성별 + 길이 조합 (핵심 분기)
// ══════════════════════════════════════════════════════════
export const genderLengthFlow: QuestionFlow = {
  id: "genderLength",
  title: "모발 정보",
  questions: [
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
  ],
};

// 남성 길이
export const maleLengthFlow: QuestionFlow = {
  id: "maleLength",
  title: "현재 기장",
  questions: [
    {
      id: "hairLength",
      text: "지금 머리 길이가 어느 정도예요?",
      subtext: "디자이너가 시술 전에 미리 파악해요",
      type: "single",
      required: true,
      options: [
        { value: "m_very_short", label: "이마 중간 이상 (매우 짧음)", emoji: "✂️" },
        { value: "m_short", label: "눈썹 위", emoji: "💇" },
        { value: "m_eyebrow", label: "눈썹 정도", emoji: "💇" },
        { value: "m_eye", label: "눈썹 아래 ~ 눈", emoji: "🧑" },
        { value: "m_nose", label: "코 ~ 입술", emoji: "🧑" },
        { value: "m_long", label: "입술 아래 (장발)", emoji: "🧔" },
      ],
    },
  ],
  next: "hairDetail",
};

// 여성 길이
export const femaleLengthFlow: QuestionFlow = {
  id: "femaleLength",
  title: "현재 기장",
  questions: [
    {
      id: "hairLength",
      text: "지금 머리 길이가 어느 정도예요?",
      subtext: "디자이너가 시술 전에 미리 파악해요",
      type: "single",
      required: true,
      options: [
        { value: "f_very_short", label: "숏컷 (귀 위)", emoji: "✂️" },
        { value: "f_short", label: "단발 (귀 ~ 턱)", emoji: "💇" },
        { value: "f_medium", label: "중단발 (턱 ~ 어깨)", emoji: "💁" },
        { value: "f_long", label: "긴머리 (어깨 ~ 가슴)", emoji: "👩" },
        { value: "f_very_long", label: "매우 김 (가슴 아래)", emoji: "👸" },
      ],
    },
  ],
  next: "hairDetail",
};

// ══════════════════════════════════════════════════════════
// 모발 상세 (공통)
// ══════════════════════════════════════════════════════════
export const hairDetailFlow: QuestionFlow = {
  id: "hairDetail",
  title: "모발 상태",
  questions: [
    {
      id: "hairType",
      text: "머리카락 상태는 어때요?",
      subtext: "모질에 맞는 시술을 준비하기 위해서예요",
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
      id: "styleFeeling",
      text: "어떤 느낌을 원하세요?",
      subtext: "말로 설명하기 어려워도 괜찮아요, 느낌만 골라주세요 ☺️",
      type: "single",
      required: true,
      options: [
        { value: "clean", label: "단정하고 깔끔한", emoji: "✂️" },
        { value: "natural", label: "부드럽고 자연스러운", emoji: "🌿" },
        { value: "volume", label: "볼륨감 있는", emoji: "💨" },
        { value: "light", label: "가볍고 시원한", emoji: "🌊" },
        { value: "trendy", label: "트렌디한 변화", emoji: "🔥" },
        { value: "trust", label: "편하게 맡길게요", emoji: "🙏" },
      ],
    },
    {
      id: "hairConcern",
      text: "지금 머리에서 불편하거나 고민인 게 있어요?",
      subtext: "해당되는 거 다 골라주세요",
      type: "multi",
      required: true,
      options: [
        { value: "none", label: "특별히 없어요", emoji: "😊" },
        { value: "damage", label: "손상이 심해요", emoji: "💔" },
        { value: "dry", label: "푸석하고 건조해요", emoji: "💧" },
        { value: "frizz", label: "곱슬/웨이브가 신경 쓰여요", emoji: "🌀" },
        { value: "flat", label: "볼륨이 없어요", emoji: "📉" },
        { value: "color_faded", label: "색이 빠졌어요", emoji: "🎨" },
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
      text: "혹시 알아두면 좋을 것이 있으세요?",
      subtext: "안전한 시술을 위해 꼭 알려주세요",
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
      id: "restriction",
      text: "스타일에 제약이 있으세요?",
      type: "single",
      required: true,
      options: [
        { value: "none", label: "없어요", emoji: "🦋" },
        { value: "formal", label: "단정해야 해요", emoji: "👔" },
        { value: "active", label: "관리 편해야 해요", emoji: "🏃" },
      ],
    },
  ],
  next: "commonFinish",
};

// ══════════════════════════════════════════════════════════
// 공통 마무리
// ══════════════════════════════════════════════════════════
export const commonFinishFlow: QuestionFlow = {
  id: "commonFinish",
  title: "마지막",
  questions: [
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
      id: "message",
      text: "마지막으로 하고 싶은 말이 있으면 자유롭게!",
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
  ],
};

// ══════════════════════════════════════════════════════════
export const allFlows: Record<string, QuestionFlow> = {
  entry: entryFlow,
  returnWhen: returnWhenFlow,
  return1mSat: return1mSatFlow,
  return1mHappy: return1mHappyFlow,
  return1mUnhappy: return1mUnhappyFlow,
  return1to3m: return1to3mFlow,
  return3to6m: return3to6mFlow,
  returnOver6m: returnOver6mFlow,
  newChannel: newChannelFlow,
  newGoal: newGoalFlow,
  newStyle: newStyleFlow,
  newExplore: newExploreFlow,
  newContent: newContentFlow,
  newJustTime: newJustTimeFlow,
  newConsult: newConsultFlow,
  genderLength: genderLengthFlow,
  maleLength: maleLengthFlow,
  femaleLength: femaleLengthFlow,
  hairDetail: hairDetailFlow,
  commonFinish: commonFinishFlow,
};

// ══════════════════════════════════════════════════════════
// 분기 로직
// ══════════════════════════════════════════════════════════
export function getNextFlowId(currentFlowId: string, answers: Record<string, string | string[]>): string | null {

  // entry → 신규/재방문 분기
  // visitType이 없거나(OFF 설정) "new"이면 → 신규 플로우 (newGoal)
  // "return"이면 → 재방문 플로우 (returnWhen)
  if (currentFlowId === "entry") {
    return answers.visitType === "return" ? "returnWhen" : "newGoal";
  }

  // returnWhen → 방문 시점별 분기
  if (currentFlowId === "returnWhen") {
    const v = answers.lastVisit as string;
    if (v === "within1") return "return1mSat";
    if (v === "1to2" || v === "2to3") return "return1to3m";
    if (v === "3to6") return "return3to6m";
    if (v === "over6") return "returnOver6m"; // 6개월 이상 → 재방문 전용
    return "return1to3m";
  }

  // 1개월 이내 만족도 분기
  if (currentFlowId === "return1mSat") {
    return answers.lastSatisfaction === "satisfied" ? "return1mHappy" : "return1mUnhappy";
  }

  // newGoal → 5가지 경로
  if (currentFlowId === "newGoal") {
    const goal = answers.goal as string;
    const map: Record<string, string> = {
      have_style: "newStyle",
      want_change: "newExplore",
      saw_content: "newContent",
      just_time: "newJustTime",
      consult: "newConsult",
    };
    return map[goal] || "genderLength";
  }

  // 성별 → 남성/여성 길이 분기
  if (currentFlowId === "genderLength") {
    return answers.gender === "male" ? "maleLength" : "femaleLength";
  }

  // 나머지는 flow.next
  const flow = allFlows[currentFlowId];
  return flow?.next || null;
}
