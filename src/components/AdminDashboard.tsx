"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import { motion } from "framer-motion";
import type { Designer } from "@/lib/designers";
import { getSalon } from "@/lib/salons";
import { ToastProvider, useToast } from "@/components/Toast";
import { toKorean } from "@/lib/koreanMap";
import { PieChart, Pie, Cell, LineChart, Line, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";

interface ConsultationItem {
  id: string;
  userName: string;
  phoneLast4: string;
  status: string;
  createdAt: string;
  briefing: { customerType: string; coreNeed: string; concern: string; recommendation: string; tags: string[] } | null;
  answers: Record<string, string>;
  hasTreatment: boolean;
  hasReview: boolean;
}

interface TreatmentItem { [key: string]: string; }
interface ReviewItem { [key: string]: string; }

// 한글 변환
const L: Record<string, Record<string, string>> = {
  visitType: { new: "신규", return: "재방문" },
  lastVisit: { within1: "1개월 이내", "1to2": "1~2개월", "2to3": "2~3개월", "3to6": "3~6개월", over6: "6개월 이상" },
  lastSatisfaction: { satisfied: "만족", unsatisfied: "불만족" },
  returnReason: { designer: "디자이너", consultation: "상담", result: "시술 결과", durability: "유지력", convenience: "편의성", other: "기타" },
  currentState: { good: "양호", slight: "조금 불편", bad: "많이 불편" },
  todayGoal: { same: "같은 시술", similar: "비슷+변화", change: "다른 스타일", consult: "상담 후 결정", maintain: "유지", fix: "수정", trim: "정돈만", different: "다른 스타일" },
  channel: { instagram: "인스타그램", youtube: "유튜브·틱톡", referral: "지인 소개", naver: "네이버 검색", nearby: "근처" },
  goal: { have_style: "스타일 확정", want_change: "변화 탐색", saw_content: "컨텐츠 참고", just_time: "관리 시기", consult: "상담 후 결정" },
  worried: { yes: "걱정됨", no: "확신" },
  priority: { easy_care: "관리 편하게", mood: "분위기 변화", work_safe: "직장 무난", impact: "확 변화" },
  feeling: { light: "가볍고 시원한", soft: "부드럽고 자연스러운", clean: "단정하고 깔끔한", bold: "확 달라 보이게" },
  discomfort: { none: "없음", styling: "손질 어려움", shape: "스타일 무너짐", volume: "컬/볼륨 안됨", color: "색 빠짐", grown: "많이 자람", heavy: "무거움", hard: "손질 어려움", boring: "지루함", damage: "손상", styling_hard: "손질 어려움", shape_lost: "무너짐", volume_lost: "볼륨 안됨", color_faded: "색 빠짐", too_short: "너무 짧음", not_expected: "기대와 다름", other: "기타" },
  changeOrNot: { change: "변화 원함", trim: "정돈만", trust: "맡김" },
  gender: { male: "남성", female: "여성" },
  hairLength: { m_very_short: "이마 중간 이상 (매우 짧음)", m_short: "눈썹 위", m_eyebrow: "눈썹 정도", m_eye: "눈썹 아래 ~ 눈", m_nose: "코 ~ 입술", m_long: "입술 아래 (장발)", f_very_short: "숏컷 (귀 위)", f_short: "단발 (귀 ~ 턱)", f_medium: "중단발 (턱 ~ 어깨)", f_long: "긴머리 (어깨 ~ 가슴)", f_very_long: "매우 김 (가슴 아래)" },
  hairType: { thin: "가늘고 적음", normal: "보통", thick: "굵고 많음", curly: "곱슬" },
  treatment: { none: "없음", color: "염색", perm: "펌", bleach: "탈색", clinic: "클리닉" },
  scalp: { none: "없음", sensitive: "두피 예민", allergy: "알레르기", hairloss: "탈모 걱정", damage: "손상" },
  restriction: { none: "없음", formal: "단정해야 함", active: "관리 편해야 함" },
  longAbsenceReason: { abroad: "해외/출장", far: "거리 멀어서", busy: "바빠서", booking: "예약 어려움", other_salon: "다른 곳 다녀봄", no_need: "필요 없었음", other: "기타" },
  lastMemory: { good: "좋은 기억", normal: "보통", bad: "아쉬움", forgot: "기억 안 남" },
};
function t(cat: string, val: string): string {
  if (!val) return "";
  if (val.includes(",")) return val.split(",").map(v => t(cat, v.trim())).join(", ");
  return L[cat]?.[val] || val;
}

function buildBriefingRows(a: Record<string, string>, prevAnswers?: Record<string, string>) {
  const rows: { label: string; value: string }[] = [];
  const getVal = (key: string) => a[key] || prevAnswers?.[key] || "";
  const show = (label: string, key: string, cat?: string) => {
    const val = getVal(key);
    if (!val || val === "없음" || val === "none") return;
    rows.push({ label, value: cat ? t(cat, val) : val });
  };

  const isNew = a["방문유형"] === "신규" || a["방문유형"] === "new";

  show("전화뒷자리", "전화뒷자리");
  show("방문유형", "방문유형", "visitType");

  if (!isNew) {
    show("마지막 방문", "마지막방문시점", "lastVisit");
    show("지난 만족도", "지난만족도", "lastSatisfaction");
    show("재방문 이유", "재방문이유", "returnReason");
    show("현재 상태", "현재상태", "currentState");
    show("불편 요소", "불편요소", "discomfort");
    {
      const raw = getVal("오늘방향");
      if (raw && raw !== "없음" && raw !== "none") {
        const translated = t("todayGoal", raw);
        rows.push({ label: "오늘 방향", value: translated !== raw ? translated : toKorean(raw) });
      }
    }
    show("부재 이유", "장기부재이유", "longAbsenceReason");
    show("지난 기억", "지난시술기억", "lastMemory");
  }

  if (isNew) {
    show("유입 경로", "유입경로", "channel");
    if (a["목적"]) {
      const goalVal = a["목적"];
      const worriedVal = a["어울림걱정"];
      let goalLabel = "";
      if (goalVal === "have_style" || goalVal === "스타일 확정") {
        goalLabel = (worriedVal === "no" || worriedVal === "확신") ? "스타일 확정" : "스타일 있음 (상담 필요)";
      } else if (goalVal === "want_change" || goalVal === "변화 탐색") {
        goalLabel = "스타일 상담 필요";
      } else if (goalVal === "saw_content" || goalVal === "컨텐츠 참고") {
        goalLabel = "레퍼런스 있음 (확인 요)";
      } else if (goalVal === "just_time" || goalVal === "관리 시기") {
        goalLabel = "정기 관리";
      } else if (goalVal === "consult" || goalVal === "상담 후 결정") {
        goalLabel = "전체 상담 필요";
      } else {
        goalLabel = goalVal;
      }
      rows.push({ label: "방문 목적", value: goalLabel });
    }
    show("원하는 스타일", "스타일설명");
    show("어울림 걱정", "어울림걱정", "worried");
    show("우선순위", "우선순위", "priority");
    show("원하는 느낌", "원하는느낌", "feeling");
    show("현재 불편", "현재불편함", "discomfort");
    show("유지 항목", "유지항목");
    show("참고 컨텐츠", "참고컨텐츠");
    show("변화/유지", "변화여부", "changeOrNot");
    show("상담 힌트", "상담힌트");
  }

  show("성별", "성별", "gender");
  show("머리 길이", "머리길이", "hairLength");
  show("모질", "모질", "hairType");
  show("시술 이력", "시술이력", "treatment");
  show("두피/모발", "두피특이사항", "scalp");
  show("제약사항", "스타일제약", "restriction");
  if (a["전달메시지"]) rows.push({ label: "전달 메시지", value: `"${a["전달메시지"]}"` });
  return rows;
}

function formatDate(d: string) {
  if (!d) return "";
  const str = d.replace(/\.\s*/g, ".").trim();
  const ampmMatch = str.match(/(\d{4})\.(\d{1,2})\.(\d{1,2})\.?\s*(AM|PM|오전|오후)\s*(\d{1,2}):(\d{1,2})(?::\d{1,2})?/i);
  if (ampmMatch) {
    const [, y, mo, day, ampm, hStr, minStr] = ampmMatch;
    let h = parseInt(hStr, 10);
    const ampmUpper = ampm.toUpperCase();
    if ((ampmUpper === "AM" || ampm === "오전") && h === 12) h = 0;
    if ((ampmUpper === "PM" || ampm === "오후") && h !== 12) h += 12;
    const label = (ampmUpper === "AM" || ampm === "오전") ? "오전" : "오후";
    const display12 = h === 0 ? 12 : h > 12 ? h - 12 : h;
    return `${y}.${mo.padStart(2, "0")}.${day.padStart(2, "0")} ${label} ${String(display12).padStart(2, "0")}:${minStr.padStart(2, "0")}`;
  }
  const numMatch = str.match(/(\d{4})\.(\d{1,2})\.(\d{1,2})\.?\s*(\d{1,2}):(\d{1,2})/);
  if (numMatch) {
    const [, y, mo, day, h, minStr] = numMatch;
    return `${y}.${mo.padStart(2, "0")}.${day.padStart(2, "0")} ${h.padStart(2, "0")}:${minStr.padStart(2, "0")}`;
  }
  return str.substring(0, 16);
}

function extractDate(d: string) {
  if (!d) return "";
  const m = d.match(/(\d{4})\.\s*(\d{1,2})\.\s*(\d{1,2})/);
  if (m) return `${m[1]}-${m[2].padStart(2, "0")}-${m[3].padStart(2, "0")}`;
  return "";
}

function parseKoreanDate(d: string): Date | null {
  if (!d) return null;
  const str = d.replace(/\.\s*/g, ".").trim();
  const ampmMatch = str.match(/(\d{4})\.(\d{1,2})\.(\d{1,2})\.?\s*(AM|PM|오전|오후)\s*(\d{1,2}):(\d{1,2})(?::\d{1,2})?/i);
  if (ampmMatch) {
    const [, y, mo, day, ampm, hStr, minStr] = ampmMatch;
    let h = parseInt(hStr, 10);
    const ampmUpper = ampm.toUpperCase();
    if ((ampmUpper === "AM" || ampm === "오전") && h === 12) h = 0;
    if ((ampmUpper === "PM" || ampm === "오후") && h !== 12) h += 12;
    return new Date(parseInt(y), parseInt(mo) - 1, parseInt(day), h, parseInt(minStr));
  }
  const numMatch = str.match(/(\d{4})\.(\d{1,2})\.(\d{1,2})\.?\s*(\d{1,2}):(\d{1,2})/);
  if (numMatch) {
    const [, y, mo, day, h, minStr] = numMatch;
    return new Date(parseInt(y), parseInt(mo) - 1, parseInt(day), parseInt(h), parseInt(minStr));
  }
  return null;
}

function calcAvgVisitCycleWeeks(consultations: ConsultationItem[], name: string, phone4: string): number | null {
  const visits = consultations
    .filter(c => c.userName === name && c.phoneLast4 === phone4)
    .map(c => parseKoreanDate(c.createdAt))
    .filter((d): d is Date => d !== null)
    .sort((a, b) => a.getTime() - b.getTime());

  if (visits.length < 2) return null;

  const gaps: number[] = [];
  for (let i = 1; i < visits.length; i++) {
    const diffDays = (visits[i].getTime() - visits[i - 1].getTime()) / (1000 * 60 * 60 * 24);
    gaps.push(diffDays);
  }
  const avgDays = gaps.reduce((a, b) => a + b, 0) / gaps.length;
  return Math.round(avgDays / 7);
}

const SURVEY_TYPE_COLORS: Record<string, string> = {
  perm:    "#FF9B71",
  color:   "#C490E4",
  mens:    "#5B9BD5",
  womens:  "#FF8FAB",
  general: "#A8C4E0",
};

function getSurveyTypeColor(answers: Record<string, string>): string {
  const raw = answers["설문타입"] || answers["surveyType"] || "";
  return SURVEY_TYPE_COLORS[raw] || SURVEY_TYPE_COLORS.general;
}

function getChangeLevel(answers: Record<string, string>): number {
  const goal = answers["오늘방향"] || answers["목적"] || answers["변화여부"] || "";
  if (!goal) return 0;
  const g = goal.toLowerCase();
  if (g === "maintain" || g === "trim" || g === "유지" || g === "정돈만") return 1;
  if (g === "similar" || g === "fix" || g === "비슷+변화" || g === "수정") return 2;
  if (g === "have_style" || g === "consult" || g === "스타일 확정" || g === "상담 후 결정") return 3;
  if (g === "want_change" || g === "change" || g === "변화 탐색" || g === "다른 스타일") return 4;
  if (g === "saw_content" || g === "bold" || g === "컨텐츠 참고") return 5;
  return 3;
}

const fieldLabels: Record<string, string> = {
  // Survey types
  'perm': '펌 전문',
  'color': '탈&염색 전문',
  'mens': '남성 전문',
  'womens': '여성 전문',
  'general': '일반',

  // Services
  'cut_perm': '커트 + 펌',
  'cut_only': '커트만',
  'perm_only': '펌만',
  'magic': '매직/셋팅',
  'cut_color': '커트 + 염색',
  'cut_bleach': '커트 + 탈색',
  'color_only': '염색만',
  'bleach_only': '탈색만',
  'bleach_color': '탈색 + 염색',
  'cut_downperm': '커트 + 다운펌',
  'cut_azperm': '커트 + 애즈펌',
  'cut_setting': '커트 + 셋팅펌',
  'eyebrow_trim': '눈썹 정리 포함',
  'clinic': '클리닉/트리트먼트',

  // Perm styles
  'natural_wave': '자연스러운 웨이브',
  'volume': '볼륨감 있는 펌',
  'hippy': '히피펌/빌드펌',
  'az': '애즈펌/가르마펌',
  'setting': '셋팅펌/다운펌',
  's_curl': 'S컬/C컬',

  // Color styles
  'tonedown': '톤다운 (어둡게)',
  'light_brown': '밝은 브라운',
  'ash_gray': '애쉬/그레이',
  'pink_red': '핑크/레드',
  'vivid': '비비드 컬러',
  'blonde': '금발/하이톤',
  'balayage': '발레아쥬/옴브레',
  'soft_brown': '부드러운 브라운',

  // Hair lengths (male)
  'm_very_short': '이마 중간 이상 (매우 짧음)',
  'm_short': '눈썹 위',
  'm_eyebrow': '눈썹 정도',
  'm_eye': '눈썹 아래 ~ 눈',
  'm_nose': '코 ~ 입술',
  'm_long': '입술 아래 (장발)',
  'twoblock': '투블럭 (짧음)',
  'above_ear': '귀 위',
  'cover_ear': '귀 덮는 정도',
  'jaw': '턱선',
  'below_jaw': '턱선 아래 (장발)',

  // Hair lengths (female)
  'f_very_short': '숏컷 (귀 위)',
  'f_short': '단발 (귀~턱)',
  'f_medium': '중단발 (턱~어깨)',
  'f_long': '긴머리 (어깨~가슴)',
  'f_very_long': '매우 김 (가슴 아래)',
  'ear_jaw': '귀~턱선 (단발)',
  'jaw_shoulder': '턱선~어깨 (중단발)',
  'below_shoulder': '어깨 아래 (중장발)',
  'below_chest': '가슴 아래 (장발)',

  // Hair types
  'thin': '가늘고 적은 편',
  'normal': '보통',
  'thick': '굵고 많은 편',
  'curly': '곱슬기 있어요',

  // Treatments / scalp
  'none': '없어요',
  'bleach': '탈색',
  'sensitive': '두피 예민',
  'allergy': '약품 알레르기',
  'hairloss': '탈모 걱정',
  'damage': '손상 심함',

  // Gender
  'male': '남성',
  'female': '여성',

  // Visit
  'new': '신규',
  'return': '재방문',
  'within1': '1개월 이내',
  '1to2': '1~2개월',
  '2to3': '2~3개월',
  '3to6': '3~6개월',
  'over6': '6개월 이상',

  // Satisfaction
  'satisfied': '만족',
  'unsatisfied': '불만족',
  'very_satisfied': '매우 만족',
  'neutral': '보통',

  // Goals / directions
  'have_style': '하고 싶은 스타일 있음',
  'want_change': '변화 주고 싶음',
  'saw_content': '컨텐츠 보고 방문',
  'just_time': '때가 된 것 같아서',
  'consult': '상담 후 결정',
  'maintain': '유지',
  'fix': '수정',
  'change': '다른 스타일',
  'same': '같은 시술',
  'similar': '비슷하게 + 변화',
  'trim': '정돈만',
  'different': '다른 스타일로',

  // Mens style
  'clean': '깔끔하고 단정한',
  'natural': '자연스럽고 부드러운',
  'trendy': '트렌디한',

  // Bangs
  'up': '이마 드러내기',
  'part': '가르마',
  'down': '내림 (뱅)',
  'any': '상관없어요',

  // Moods
  'light': '가볍고 시원한',
  'soft': '부드럽고 자연스러운',
  'bold': '확 달라 보이고 싶어요',

  // Restrictions
  'formal': '단정해야 함',
  'active': '관리 편해야 함',

  // Return reasons
  'designer': '디자이너가 좋아서',
  'consultation': '상담이 좋아서',
  'result': '시술 결과가 좋아서',
  'durability': '유지력이 좋아서',
  'convenience': '위치/편의성',

  // Discomfort
  'styling': '손질 어려움',
  'shape': '스타일 무너짐',
  'grown': '많이 자람',
  'heavy': '무거움',
  'hard': '손질 어려움',
  'boring': '지루함',
  'styling_hard': '손질 어려움',
  'shape_lost': '스타일 무너짐',
  'volume_lost': '볼륨 유지 안됨',
  'color_faded': '색 빠짐',
  'too_short': '너무 짧게 잘림',
  'not_expected': '기대와 달랐음',

  // Bleach history
  'once': '1회 탈색',
  'twice': '2~3회 탈색',
  'many': '4회 이상',
  'unknown': '잘 모르겠어요',

  // Long absence
  'abroad': '해외/출장',
  'far': '거리 멀어서',
  'busy': '바빠서',
  'booking': '예약 어려움',
  'other_salon': '다른 곳 다녀봄',
  'no_need': '필요 없었음',

  // Memory
  'good': '좋은 기억',
  'bad': '아쉬웠어요',
  'forgot': '기억 안 남',

  // Channels
  'instagram': '인스타그램',
  'youtube': '유튜브·틱톡',
  'referral': '지인 소개',
  'naver': '네이버 검색',
  'nearby': '근처라서',

  // Age
  '10s': '10대',
  '20s': '20대',
  '30s': '30대',
  '40s': '40대',
  '50s': '50대 이상',

  // Yes/No
  'yes': '네',
  'no': '아니요',

  // Consult hints
  'cut': '커트',
  'total': '전체',

  // Today goals
  'try_again': '다시 해보고 싶어서',
  'trust': '맡길게요',
  'easy_care': '관리 편하게',
  'mood': '분위기 변화',
  'work_safe': '직장 무난하게',
  'impact': '확 바꾸고 싶어요',
};

function translateValue(val: string): string {
  if (!val) return '';
  return val.split(',').map(v => fieldLabels[v.trim()] || v.trim()).join(', ');
}

function generateNaturalSummary(answers: Record<string, string>): string {
  const wantParts: string[] = [];
  const ans = answers;
  if (ans["원하는느낌"]) wantParts.push(toKorean(ans["원하는느낌"]) + " 느낌");
  if (ans["목적"]) wantParts.push(toKorean(ans["목적"]));
  if (ans["피할스타일"] || ans["절대싫은것"]) {
    const hate = ans["피할스타일"] || ans["절대싫은것"];
    wantParts.push(toKorean(hate) + " 싫어해요");
  }
  return wantParts.join(", ") || "편하게 맡길게요";
}

function getOneLineSummary(answers: Record<string, string>): string {
  if (answers["스타일설명"]) return answers["스타일설명"].slice(0, 30);
  if (answers["오늘방향"]) return answers["오늘방향"];
  if (answers["목적"]) return answers["목적"];
  if (answers["불편요소"] && answers["불편요소"] !== "없음") return answers["불편요소"];
  return "상담 완료";
}

function getSurveyTypeEmoji(answers: Record<string, string>): string {
  const gender = answers["성별"];
  const treatment = answers["시술이력"] || "";
  const permStyle = answers["펌스타일"] || answers["컬스타일"] || "";
  const colorStyle = answers["컬러스타일"] || answers["염색스타일"] || "";

  if (permStyle) return "🌀";
  if (colorStyle) return "🎨";
  if (gender === "male" || gender === "남성") return "👨";
  if (gender === "female" || gender === "여성") return "👩";
  if (treatment.includes("펌")) return "🌀";
  if (treatment.includes("염색") || treatment.includes("탈색")) return "🎨";
  return "✨";
}

function generateBriefingSummary(answers: Record<string, string>): string {
  const parts: string[] = [];
  if (answers["목적"]) parts.push(answers["목적"]);
  if (answers["오늘방향"]) parts.push(answers["오늘방향"]);
  if (answers["불편요소"] && answers["불편요소"] !== "없음") parts.push(answers["불편요소"] + " 고민");
  if (answers["두피특이사항"] && answers["두피특이사항"] !== "없음") parts.push(answers["두피특이사항"]);
  return parts.join(", ") || "상담 완료";
}

function getChosung(str: string) {
  const cho = ["ㄱ","ㄲ","ㄴ","ㄷ","ㄸ","ㄹ","ㅁ","ㅂ","ㅃ","ㅅ","ㅆ","ㅇ","ㅈ","ㅉ","ㅊ","ㅋ","ㅌ","ㅍ","ㅎ"];
  const code = str.charCodeAt(0) - 44032;
  if (code < 0 || code > 11171) return str[0] || "";
  return cho[Math.floor(code / 588)] || str[0];
}

const PRICE_RANGES = ["3만원 이하", "3~5만원", "5~10만원", "10~15만원", "15~20만원", "20만원 이상"];

export default function AdminDashboard({ designer, initialTab, salonId }: { designer: Designer; initialTab?: "list" | "treatments" | "reviews" | "report" | "qr" | "clients"; salonId?: string }) {
  return (
    <ToastProvider>
      <AdminDashboardInner designer={designer} initialTab={initialTab} salonId={salonId} />
    </ToastProvider>
  );
}

function AdminDashboardInner({ designer, initialTab, salonId }: { designer: Designer; initialTab?: "list" | "treatments" | "reviews" | "report" | "qr" | "clients"; salonId?: string }) {
  const [consultations, setConsultations] = useState<ConsultationItem[]>([]);
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [treatments, setTreatments] = useState<TreatmentItem[]>([]);
  const [tab, setTab] = useState<"list" | "treatments" | "reviews" | "report" | "qr" | "clients">(initialTab ?? "list");
  const [clientSearch, setClientSearch] = useState("");
  const [clientSort, setClientSort] = useState<"visits" | "name">("visits");
  const [selectedClientKey, setSelectedClientKey] = useState<string | null>(null);
  const [clientMemos, setClientMemos] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [dataLoaded, setDataLoaded] = useState(false);
  const [search, setSearch] = useState("");
  const [dateFilter, setDateFilter] = useState("");
  const [sort, setSort] = useState<"latest" | "name">("latest");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [showTreatmentForm, setShowTreatmentForm] = useState(false);
  const [editingTreatment, setEditingTreatment] = useState<TreatmentItem | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const showToast = useToast();
  const [churnFilter, setChurnFilter] = useState(false);
  const [reportMonth, setReportMonth] = useState(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  });
  const [treatDateFilter, setTreatDateFilter] = useState("");
  const [treatTypeFilter, setTreatTypeFilter] = useState("");

  // ── AI analysis state ──
  interface AiAnalysis {
    personality?: string;
    pattern?: string;
    concern?: string;
    suggestion?: string;
    talkingPoint?: string;
    riskLevel?: "low" | "medium" | "high";
  }
  const [aiAnalysis, setAiAnalysis] = useState<AiAnalysis | null>(null);
  const [aiAnalysisLoading, setAiAnalysisLoading] = useState(false);
  const [aiAnalysisId, setAiAnalysisId] = useState<string | null>(null);

  // ── Monthly insight state ──
  interface MonthlyInsight {
    summary?: string;
    trends?: string;
    strengths?: string;
    improvements?: string;
    nextMonthSuggestion?: string;
    monthOverMonth?: string;
    error?: string;
  }
  const [monthlyInsight, setMonthlyInsight] = useState<MonthlyInsight | null>(null);
  const [monthlyInsightLoading, setMonthlyInsightLoading] = useState(false);
  const [monthlyInsightMonth, setMonthlyInsightMonth] = useState<string | null>(null);

  // ── Report period state ──
  const [reportPeriod, setReportPeriod] = useState<"today" | "yesterday" | "3days" | "weekly" | "monthly">("monthly");

  const fetchData = useCallback(async (force = false) => {
    if (!force && dataLoaded) return;
    try {
      setLoading(true);
      const res = await fetch(`/api/admin?designerId=${designer.id}&salonId=${salonId || "acti"}`, { cache: "no-store" });
      const data = await res.json();
      setConsultations(data.consultations || []);
      setReviews(data.reviews || []);
      setTreatments(data.treatments || []);
      setDataLoaded(true);
    } catch { /* */ }
    setLoading(false);
  }, [designer.id, dataLoaded]);

  useEffect(() => { fetchData(false); }, [fetchData]);

  // 고객 메모 sessionStorage 로드
  useEffect(() => {
    try {
      const stored = sessionStorage.getItem(`${salonId || "acti"}_client_memos_${designer.id}`);
      if (stored) setClientMemos(JSON.parse(stored));
    } catch { /* ignore */ }
  }, [designer.id]);

  const saveClientMemo = (key: string, memo: string) => {
    const updated = { ...clientMemos, [key]: memo };
    setClientMemos(updated);
    try { sessionStorage.setItem(`${salonId || "acti"}_client_memos_${designer.id}`, JSON.stringify(updated)); } catch { /* ignore */ }
  };

  const siteUrl = typeof window !== "undefined" ? window.location.origin : "";
  const reviewUrl = `${siteUrl}/${designer.slug}/review`;

  const churnRiskNames = useMemo(() => {
    const names = new Set<string>();
    reviews.forEach(r => {
      const satisfaction = Number(r["전체만족도"]);
      const revisit = r["재방문의향"];
      if (satisfaction <= 3 && revisit === "잘 모르겠어요") {
        names.add(r["고객명"]);
      }
    });
    return names;
  }, [reviews]);

  const overdueCustomers = useMemo(() => {
    const today = new Date();
    const latestTreatByCustomer: Record<string, TreatmentItem> = {};
    treatments.forEach(tr => {
      const name = tr["고객명"];
      if (!name) return;
      const existing = latestTreatByCustomer[name];
      if (!existing) {
        latestTreatByCustomer[name] = tr;
      } else {
        const da = parseKoreanDate(tr["기록시간"]);
        const db = parseKoreanDate(existing["기록시간"]);
        if (da && db && da.getTime() > db.getTime()) {
          latestTreatByCustomer[name] = tr;
        }
      }
    });

    const result: { name: string; phone4: string; expectedDate: Date; daysOverdue: number }[] = [];
    Object.values(latestTreatByCustomer).forEach(tr => {
      const weeksStr = tr["다음방문주기"];
      if (!weeksStr) return;
      const weeksMatch = weeksStr.match(/(\d+)/);
      if (!weeksMatch) return;
      const weeks = parseInt(weeksMatch[1], 10);
      const treatDate = parseKoreanDate(tr["기록시간"]);
      if (!treatDate) return;
      const expectedDate = new Date(treatDate.getTime() + weeks * 7 * 24 * 60 * 60 * 1000);
      const overdueDays = Math.floor((today.getTime() - expectedDate.getTime()) / (1000 * 60 * 60 * 24));
      if (overdueDays > 14) {
        const matchingConsult = consultations.find(c => c.userName === tr["고객명"]);
        result.push({
          name: tr["고객명"],
          phone4: matchingConsult?.phoneLast4 || "",
          expectedDate,
          daysOverdue: overdueDays,
        });
      }
    });
    result.sort((a, b) => b.daysOverdue - a.daysOverdue);
    return result;
  }, [treatments, consultations]);

  const filtered = useMemo(() => {
    let list = [...consultations];
    if (search) {
      const s = search.toLowerCase();
      list = list.filter(c => c.userName.toLowerCase().includes(s) || c.phoneLast4.includes(s));
    }
    if (dateFilter) {
      list = list.filter(c => extractDate(c.createdAt) === dateFilter);
    }
    if (churnFilter) {
      list = list.filter(c => churnRiskNames.has(c.userName));
    }
    if (sort === "name") {
      list.sort((a, b) => {
        const ca = getChosung(a.userName || "힣");
        const cb = getChosung(b.userName || "힣");
        return ca.localeCompare(cb, "ko");
      });
    }
    return list;
  }, [consultations, search, dateFilter, sort, churnFilter, churnRiskNames]);

  const selected = consultations.find((c) => c.id === selectedId);

  const selectedTreatments = selected ? treatments.filter(tr => tr["고객명"] === selected.userName) : [];
  const selectedReviews = selected ? reviews.filter(r => r["고객명"] === selected.userName) : [];

  // Fetch AI analysis when a consultation is selected (only once per consultation)
  useEffect(() => {
    if (!selected || aiAnalysisId === selected.id) return;
    setAiAnalysis(null);
    setAiAnalysisLoading(true);
    setAiAnalysisId(selected.id);

    const allHistory = consultations
      .filter(c => c.userName === selected.userName && c.phoneLast4 === selected.phoneLast4)
      .slice(0, 5)
      .map(c => c.answers);

    fetch("/api/ai/analyze-customer", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        allHistory,
        currentAnswers: selected.answers,
      }),
    })
      .then(r => r.json())
      .then(data => {
        if (data.analysis) setAiAnalysis(data.analysis);
      })
      .catch(() => { /* graceful degradation */ })
      .finally(() => setAiAnalysisLoading(false));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected?.id]);

  const avgVisitCycleWeeks = useMemo(() => {
    if (!selected) return null;
    const isReturn = selected.answers["방문유형"] === "재방문" || selected.answers["방문유형"] === "return";
    if (!isReturn) return null;
    return calcAvgVisitCycleWeeks(consultations, selected.userName, selected.phoneLast4);
  }, [selected, consultations]);

  const prevConsultationAnswers = useMemo(() => {
    if (!selected) return undefined;
    const isReturn = selected.answers["방문유형"] === "재방문" || selected.answers["방문유형"] === "return";
    if (!isReturn) return undefined;
    const prev = consultations
      .filter(c =>
        c.id !== selected.id &&
        c.userName === selected.userName &&
        c.phoneLast4 === selected.phoneLast4
      )
      .sort((a, b) => {
        const da = parseKoreanDate(a.createdAt);
        const db = parseKoreanDate(b.createdAt);
        return (db?.getTime() ?? 0) - (da?.getTime() ?? 0);
      })[0];
    return prev?.answers;
  }, [selected, consultations]);

  const [showDownload, setShowDownload] = useState(false);

  function downloadCsv(headers: string[], rows: string[][], filename: string) {
    const BOM = '\uFEFF';
    const csv = [headers.join(','), ...rows.map(r => r.map(c => `"${String(c).replace(/"/g, '""')}"`).join(','))].join('\n');
    const blob = new Blob([BOM + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    setTimeout(() => {
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    }, 100);
  }

  const salonInfo = getSalon(salonId || "acti");
  const salonName = salonInfo?.name || "HAIO";

  const handleDownloadConsultations = () => {
    const now = new Date();
    const ym = `${now.getFullYear()}년${now.getMonth() + 1}월`;
    const headers = ["접수시간", "고객명", "전화뒷자리", "방문유형", "성별", "연령대", "유입경로", "시술이력", "전달메시지", "상태"];
    const rows = consultations.map(c => [
      c.createdAt, c.userName, c.phoneLast4,
      c.answers["방문유형"] || "", c.answers["성별"] || "", c.answers["연령대"] || "",
      c.answers["유입경로"] || "", c.answers["시술이력"] || "", c.answers["전달메시지"] || "",
      c.hasTreatment ? "시술완료" : "미완료",
    ]);
    downloadCsv(headers, rows, `${salonName}_상담_${designer.name}${designer.title}_${ym}.csv`);
    setShowDownload(false);
  };

  const handleDownloadTreatments = () => {
    const now = new Date();
    const ym = `${now.getFullYear()}년${now.getMonth() + 1}월`;
    const headers = ["기록시간", "고객명", "시술종류", "금액대", "결제금액", "약제메모", "다음방문주기", "상담일치도", "고객반응", "특이사항"];
    const rows = treatments.map(tr => [
      tr["기록시간"] || "", tr["고객명"] || "", tr["시술종류"] || "", tr["금액대"] || "",
      tr["결제금액"] || "", tr["약제메모"] || "", tr["다음방문주기"] || "",
      tr["문진일치도"] || "", tr["고객반응"] || "", tr["특이사항"] || "",
    ]);
    downloadCsv(headers, rows, `${salonName}_시술기록_${designer.name}${designer.title}_${ym}.csv`);
    setShowDownload(false);
  };

  const handleDownloadReviews = () => {
    const now = new Date();
    const ym = `${now.getFullYear()}년${now.getMonth() + 1}월`;
    const headers = ["작성시간", "고객명", "전체만족도", "기대일치도", "재방문의향", "불편사항", "한마디"];
    const rows = reviews.map(r => [
      r["작성시간"] || "", r["고객명"] || "", r["전체만족도"] || "",
      r["기대일치도"] || "", r["재방문의향"] || "", r["불편사항"] || "", r["한마디"] || "",
    ]);
    downloadCsv(headers, rows, `${salonName}_리뷰_${designer.name}${designer.title}_${ym}.csv`);
    setShowDownload(false);
  };

  const handleDownloadAll = () => {
    const now = new Date();
    const ym = `${now.getFullYear()}년${now.getMonth() + 1}월`;
    // 문진
    const cHeaders = ["접수시간", "고객명", "전화뒷자리", "방문유형", "성별", "연령대", "유입경로", "시술이력", "전달메시지", "상태"];
    const cRows = consultations.map(c => [
      c.createdAt, c.userName, c.phoneLast4,
      c.answers["방문유형"] || "", c.answers["성별"] || "", c.answers["연령대"] || "",
      c.answers["유입경로"] || "", c.answers["시술이력"] || "", c.answers["전달메시지"] || "",
      c.hasTreatment ? "시술완료" : "미완료",
    ]);
    downloadCsv(cHeaders, cRows, `${salonName}_상담_${designer.name}${designer.title}_${ym}.csv`);
    // 시술기록
    const tHeaders = ["기록시간", "고객명", "시술종류", "금액대", "결제금액", "약제메모", "다음방문주기", "상담일치도", "고객반응", "특이사항"];
    const tRows = treatments.map(tr => [
      tr["기록시간"] || "", tr["고객명"] || "", tr["시술종류"] || "", tr["금액대"] || "",
      tr["결제금액"] || "", tr["약제메모"] || "", tr["다음방문주기"] || "",
      tr["문진일치도"] || "", tr["고객반응"] || "", tr["특이사항"] || "",
    ]); // 문진일치도 Firestore key는 유지
    downloadCsv(tHeaders, tRows, `${salonName}_시술기록_${designer.name}${designer.title}_${ym}.csv`);
    // 리뷰
    const rHeaders = ["작성시간", "고객명", "전체만족도", "기대일치도", "재방문의향", "불편사항", "한마디"];
    const rRows = reviews.map(r => [
      r["작성시간"] || "", r["고객명"] || "", r["전체만족도"] || "",
      r["기대일치도"] || "", r["재방문의향"] || "", r["불편사항"] || "", r["한마디"] || "",
    ]);
    downloadCsv(rHeaders, rRows, `${salonName}_리뷰_${designer.name}${designer.title}_${ym}.csv`);
    setShowDownload(false);
  };

  const handleDownloadMonthlyReport = () => {
    const [year, month] = reportMonth.split("-").map(Number);
    const ymLabel = `${year}년${month}월`;
    const monthConsultations = consultations.filter(c => {
      const d = parseKoreanDate(c.createdAt);
      return d && d.getFullYear() === year && d.getMonth() + 1 === month;
    });
    const monthTreatments = treatments.filter(tr => {
      const d = parseKoreanDate(tr["기록시간"]);
      return d && d.getFullYear() === year && d.getMonth() + 1 === month;
    });
    const monthReviews = reviews.filter(r => {
      const d = parseKoreanDate(r["작성시간"]);
      return d && d.getFullYear() === year && d.getMonth() + 1 === month;
    });

    const totalCustomers = monthConsultations.length;
    const newCustomers = monthConsultations.filter(c => c.answers["방문유형"] === "신규" || c.answers["방문유형"] === "new").length;
    const returnCustomers = totalCustomers - newCustomers;
    const totalRevenue = monthTreatments.reduce((sum, tr) => {
      const n = parseInt((tr["결제금액"] || "").replace(/[,원\s]/g, ""), 10);
      return sum + (isNaN(n) ? 0 : n);
    }, 0);
    const avgSatisfaction = monthReviews.length > 0
      ? (monthReviews.reduce((sum, r) => sum + (Number(r["전체만족도"]) || 0), 0) / monthReviews.length).toFixed(1)
      : "-";
    const avgMatch = monthReviews.length > 0
      ? (monthReviews.reduce((sum, r) => sum + (Number(r["기대일치도"]) || 0), 0) / monthReviews.length).toFixed(1)
      : "-";

    const headers = ["항목", "값"];
    const rows: string[][] = [
      ["리포트 기간", `${year}년 ${month}월`],
      ["디자이너", `${designer.name} ${designer.title}`],
      ["총 고객 수", String(totalCustomers)],
      ["신규 고객", String(newCustomers)],
      ["재방문 고객", String(returnCustomers)],
      ["시술 건수", String(monthTreatments.length)],
      ["총 매출 (원)", totalRevenue > 0 ? String(totalRevenue) : "-"],
      ["객단가 (원)", totalRevenue > 0 && totalCustomers > 0 ? String(Math.round(totalRevenue / totalCustomers)) : "-"],
      ["리뷰 수", String(monthReviews.length)],
      ["평균 만족도", avgSatisfaction],
      ["평균 기대일치도", avgMatch],
    ];
    downloadCsv(headers, rows, `${salonName}_월간리포트_${designer.name}${designer.title}_${ymLabel}.csv`);
    setShowDownload(false);
  };

  const [treatForm, setTreatForm] = useState({
    procedures: [] as string[], priceRange: "", price: "", memo: "", nextVisitWeeks: "6",
    matchLevel: "same", customerReaction: "satisfied", specialNote: "",
  });
  const procedureList = ["커트", "염색", "펌", "클리닉", "매직", "탈색", "두피케어", "기타"];

  const submitTreatment = async (rowIndex?: number) => {
    if (isSubmitting) return;

    if (!rowIndex && !editingTreatment) {
      const customerName = selected?.userName || "이름 미입력";
      const todayStr = new Date().toISOString().substring(0, 10);
      const hasTodayRecord = treatments.some(tr => {
        if (tr["고객명"] !== customerName) return false;
        const recDate = extractDate(tr["기록시간"]);
        return recDate === todayStr;
      });
      if (hasTodayRecord) {
        const confirmed = confirm("이미 입력된 기록이 있습니다. 수정하시겠습니까?");
        if (!confirmed) return;
      }
    }

    setIsSubmitting(true);
    try {
      await fetch("/api/treatment", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          designerId: designer.id,
          customerName: editingTreatment ? editingTreatment["고객명"] : selected?.userName || "이름 미입력",
          rowIndex,
          salonId: salonId || "acti",
          ...treatForm,
          price: Number(treatForm.price) || 0,
          nextVisitWeeks: Number(treatForm.nextVisitWeeks) || 6,
        }),
      });
    } finally {
      setIsSubmitting(false);
    }
    setShowTreatmentForm(false);
    setEditingTreatment(null);
    fetchData(true);
  };

  const openEditTreatment = (tr: TreatmentItem) => {
    const matchMap: Record<string, string> = { "거의 같음": "same", "조금 달랐음": "partial", "많이 달랐음": "different" };
    const reactionMap: Record<string, string> = { "매우 만족": "very_satisfied", "만족": "satisfied", "보통": "neutral", "불만족": "unsatisfied" };
    setTreatForm({
      procedures: tr["시술종류"] ? tr["시술종류"].split(",").map(s => s.trim()) : [],
      priceRange: tr["금액대"] || "",
      price: tr["결제금액"] || "", memo: tr["약제메모"] || "",
      nextVisitWeeks: tr["다음방문주기"] ? tr["다음방문주기"].replace("주", "") : "6",
      matchLevel: matchMap[tr["문진일치도"]] || tr["문진일치도"] || "same",
      customerReaction: reactionMap[tr["고객반응"]] || tr["고객반응"] || "satisfied",
      specialNote: tr["특이사항"] || "",
    });
    setEditingTreatment(tr);
  };

  // 시술 기록 폼 UI
  const treatmentFormUI = (onSubmit: () => void, title: string, submitLabel: string) => (
    <div className="bg-acti-dark-surface rounded-xl overflow-hidden">
      <div className="border-b border-acti-dark-border px-5 py-4">
        <h2 className="text-sm font-semibold text-acti-dark-text">{title}</h2>
      </div>
      <div className="p-5 space-y-5">
        <div>
          <label className="text-xs text-acti-dark-secondary uppercase tracking-wide">시술 종류</label>
          <div className="mt-2 flex flex-wrap gap-2">
            {procedureList.map((p) => (
              <button key={p}
                onClick={() => setTreatForm(f => ({ ...f, procedures: f.procedures.includes(p) ? f.procedures.filter(x => x !== p) : [...f.procedures, p] }))}
                className={`px-3 py-1.5 text-sm border rounded-lg transition-colors ${
                  treatForm.procedures.includes(p)
                    ? "border-acti-accent bg-acti-accent text-white"
                    : "border-acti-dark-border bg-transparent text-acti-dark-text"
                }`}>
                {p}
              </button>
            ))}
          </div>
        </div>
        <div>
          <label className="text-xs text-acti-dark-secondary uppercase tracking-wide">금액대</label>
          <select value={treatForm.priceRange} onChange={e => setTreatForm(f => ({ ...f, priceRange: e.target.value }))}
            className="mt-2 w-full px-3 py-2.5 border border-acti-dark-border bg-acti-dark-bg text-acti-dark-text text-sm rounded-[10px] outline-none">
            <option value="">선택 안 함</option>
            {PRICE_RANGES.map(r => <option key={r} value={r}>{r}</option>)}
          </select>
        </div>
        <div>
          <label className="text-xs text-acti-dark-secondary uppercase tracking-wide">결제 금액</label>
          <input value={treatForm.price} onChange={e => setTreatForm(f => ({ ...f, price: e.target.value }))}
            className="mt-2 w-full bg-acti-dark-bg border border-acti-dark-border text-acti-dark-text py-2.5 px-3 text-sm outline-none rounded-[10px] placeholder-acti-dark-secondary"
            placeholder="예: 150000" inputMode="numeric" />
        </div>
        <div>
          <label className="text-xs text-acti-dark-secondary uppercase tracking-wide">약제·시술 메모</label>
          <textarea value={treatForm.memo} onChange={e => setTreatForm(f => ({ ...f, memo: e.target.value }))}
            className="mt-2 w-full bg-acti-dark-bg border border-acti-dark-border text-acti-dark-text py-2.5 px-3 text-sm outline-none rounded-[10px] placeholder-acti-dark-secondary resize-none"
            rows={2} placeholder="염색번호, 펌 약제 등" />
        </div>
        <div className="grid grid-cols-3 gap-3">
          <div>
            <label className="text-xs text-acti-dark-secondary uppercase tracking-wide">다음 방문</label>
            <select value={treatForm.nextVisitWeeks} onChange={e => setTreatForm(f => ({ ...f, nextVisitWeeks: e.target.value }))}
              className="mt-2 w-full px-2 py-2.5 border border-acti-dark-border bg-acti-dark-bg text-acti-dark-text text-sm rounded-[10px] outline-none">
              {Array.from({ length: 16 }, (_, i) => i + 1).map(w => <option key={w} value={String(w)}>{w}주</option>)}
            </select>
          </div>
          <div>
            <label className="text-xs text-acti-dark-secondary uppercase tracking-wide">일치도</label>
            <select value={treatForm.matchLevel} onChange={e => setTreatForm(f => ({ ...f, matchLevel: e.target.value }))}
              className="mt-2 w-full px-2 py-2.5 border border-acti-dark-border bg-acti-dark-bg text-acti-dark-text text-sm rounded-[10px] outline-none">
              <option value="same">같음</option><option value="partial">조금 다름</option><option value="different">많이 다름</option>
            </select>
          </div>
          <div>
            <label className="text-xs text-acti-dark-secondary uppercase tracking-wide">고객 반응</label>
            <select value={treatForm.customerReaction} onChange={e => setTreatForm(f => ({ ...f, customerReaction: e.target.value }))}
              className="mt-2 w-full px-2 py-2.5 border border-acti-dark-border bg-acti-dark-bg text-acti-dark-text text-sm rounded-[10px] outline-none">
              <option value="very_satisfied">매우만족</option><option value="satisfied">만족</option><option value="neutral">보통</option><option value="unsatisfied">불만족</option>
            </select>
          </div>
        </div>
        <div>
          <label className="text-xs text-acti-dark-secondary uppercase tracking-wide">특이사항</label>
          <textarea value={treatForm.specialNote} onChange={e => setTreatForm(f => ({ ...f, specialNote: e.target.value }))}
            className="mt-2 w-full bg-acti-dark-bg border border-acti-dark-border text-acti-dark-text py-2.5 px-3 text-sm outline-none rounded-[10px] placeholder-acti-dark-secondary resize-none"
            rows={2} />
        </div>
      </div>
      <div className="px-5 pb-5">
        <button onClick={onSubmit} disabled={isSubmitting}
          className={`w-full py-3 bg-acti-accent text-white text-sm font-medium rounded-xl transition-opacity ${isSubmitting ? "opacity-50 cursor-not-allowed" : ""}`}>
          {isSubmitting ? "저장 중..." : submitLabel}
        </button>
      </div>
    </div>
  );

  // 리포트 탭
  const renderReportTab = () => {
    const [year, month] = reportMonth.split("-").map(Number);
    const koreanMonthLabel = `${year}년 ${month}월`;

    const monthOptions = Array.from({ length: 12 }, (_, i) => {
      const m = i + 1;
      const val = `${year}-${String(m).padStart(2, "0")}`;
      return { value: val, label: `${m}월` };
    });

    // ── Period date range calculation ──
    const now = new Date();
    const getPeriodRange = (): { start: Date; end: Date } => {
      const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0);
      switch (reportPeriod) {
        case "today":
          return { start: todayStart, end: now };
        case "yesterday": {
          const yStart = new Date(todayStart); yStart.setDate(yStart.getDate() - 1);
          const yEnd = new Date(yStart); yEnd.setHours(23, 59, 59, 999);
          return { start: yStart, end: yEnd };
        }
        case "3days": {
          const s = new Date(todayStart); s.setDate(s.getDate() - 2);
          return { start: s, end: now };
        }
        case "weekly": {
          const dayOfWeek = now.getDay(); // 0=Sun
          const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
          const mondayStart = new Date(todayStart); mondayStart.setDate(mondayStart.getDate() + diffToMonday);
          return { start: mondayStart, end: now };
        }
        default: // monthly — will use monthConsultations below
          return { start: new Date(year, month - 1, 1), end: new Date(year, month, 0, 23, 59, 59) };
      }
    };

    const periodRange = getPeriodRange();

    const monthConsultations = consultations.filter(c => {
      const d = parseKoreanDate(c.createdAt);
      return d && d.getFullYear() === year && d.getMonth() + 1 === month;
    });
    const monthTreatments = treatments.filter(tr => {
      const d = parseKoreanDate(tr["기록시간"]);
      return d && d.getFullYear() === year && d.getMonth() + 1 === month;
    });
    const monthReviews = reviews.filter(r => {
      const d = parseKoreanDate(r["작성시간"]);
      return d && d.getFullYear() === year && d.getMonth() + 1 === month;
    });

    // Period-filtered data (for non-monthly periods, filter by range)
    const periodConsultations = reportPeriod === "monthly" ? monthConsultations : consultations.filter(c => {
      const d = parseKoreanDate(c.createdAt);
      return d && d >= periodRange.start && d <= periodRange.end;
    });
    const periodTreatments = reportPeriod === "monthly" ? monthTreatments : treatments.filter(tr => {
      const d = parseKoreanDate(tr["기록시간"]);
      return d && d >= periodRange.start && d <= periodRange.end;
    });
    const periodReviews = reportPeriod === "monthly" ? monthReviews : reviews.filter(r => {
      const d = parseKoreanDate(r["작성시간"]);
      return d && d >= periodRange.start && d <= periodRange.end;
    });

    const totalCustomers = periodConsultations.length;
    const newCustomers = periodConsultations.filter(c => c.answers["방문유형"] === "신규" || c.answers["방문유형"] === "new").length;
    const returnCustomers = totalCustomers - newCustomers;

    const avgSatisfaction = periodReviews.length > 0
      ? (periodReviews.reduce((sum, r) => sum + (Number(r["전체만족도"]) || 0), 0) / periodReviews.length).toFixed(1)
      : null;
    const avgMatch = periodReviews.length > 0
      ? (periodReviews.reduce((sum, r) => sum + (Number(r["기대일치도"]) || 0), 0) / periodReviews.length).toFixed(1)
      : null;

    const totalRevenue = periodTreatments.reduce((sum, tr) => {
      const raw = (tr["결제금액"] || "").replace(/[,원\s]/g, "");
      const n = parseInt(raw, 10);
      return sum + (isNaN(n) ? 0 : n);
    }, 0);
    const formattedRevenue = totalRevenue > 0 ? `${totalRevenue.toLocaleString()}` : null;
    const avgPerCustomer = totalRevenue > 0 && totalCustomers > 0
      ? Math.round(totalRevenue / totalCustomers)
      : null;

    const complaintCount: Record<string, number> = {};
    periodReviews.forEach(r => {
      const val = r["불편사항"];
      if (val && val !== "없었어요" && val !== "") {
        val.split(",").forEach(v => {
          const key = v.trim();
          if (key) complaintCount[key] = (complaintCount[key] || 0) + 1;
        });
      }
    });
    const top3Complaints = Object.entries(complaintCount).sort((a, b) => b[1] - a[1]).slice(0, 3);

    const revisitCount: Record<string, number> = { "꼭 올게요!": 0, "아마도요": 0, "잘 모르겠어요": 0 };
    periodReviews.forEach(r => {
      const v = r["재방문의향"];
      if (v in revisitCount) revisitCount[v]++;
    });

    const channelCount: Record<string, number> = {};
    periodConsultations
      .filter(c => c.answers["방문유형"] === "신규" || c.answers["방문유형"] === "new")
      .forEach(c => {
        const ch = c.answers["유입경로"];
        if (ch) {
          const label = t("channel", ch);
          channelCount[label] = (channelCount[label] || 0) + 1;
        }
      });
    const channelEntries = Object.entries(channelCount).sort((a, b) => b[1] - a[1]);
    const maxChannel = channelEntries.length > 0 ? channelEntries[0][1] : 1;

    const treatTypeCount: Record<string, number> = {};
    periodTreatments.forEach(tr => {
      const val = tr["시술종류"] || "";
      val.split(",").forEach(v => {
        const key = v.trim();
        if (key) treatTypeCount[key] = (treatTypeCount[key] || 0) + 1;
      });
    });
    const treatTypeEntries = Object.entries(treatTypeCount).sort((a, b) => b[1] - a[1]);
    const maxTreatType = treatTypeEntries.length > 0 ? treatTypeEntries[0][1] : 1;

    const getPrevAnswers = (c: ConsultationItem): Record<string, string> | undefined => {
      return consultations
        .filter(prev => prev.id !== c.id && prev.userName === c.userName && prev.phoneLast4 === c.phoneLast4)
        .sort((a, b) => {
          const da = parseKoreanDate(a.createdAt);
          const db = parseKoreanDate(b.createdAt);
          return (db?.getTime() ?? 0) - (da?.getTime() ?? 0);
        })[0]?.answers;
    };

    const ageGroupCount: Record<string, number> = {};
    periodConsultations.forEach(c => {
      const v = c.answers["연령대"] || getPrevAnswers(c)?.["연령대"];
      if (v) ageGroupCount[v] = (ageGroupCount[v] || 0) + 1;
    });
    const ageOrder = ["10대", "20대", "30대", "40대", "50대 이상"];
    const ageEntries = ageOrder
      .map(k => [k, ageGroupCount[k] || 0] as [string, number])
      .filter(([, c]) => c > 0);
    const maxAge = ageEntries.length > 0 ? Math.max(...ageEntries.map(([, c]) => c)) : 1;

    const genderCount: Record<string, number> = {};
    periodConsultations.forEach(c => {
      const v = c.answers["성별"] || getPrevAnswers(c)?.["성별"];
      if (v) {
        const label = t("gender", v);
        genderCount[label] = (genderCount[label] || 0) + 1;
      }
    });
    const genderEntries = Object.entries(genderCount).sort((a, b) => b[1] - a[1]);
    const totalGender = genderEntries.reduce((s, [, c]) => s + c, 0);

    const reactionCount: Record<string, number> = {};
    periodTreatments.forEach(tr => {
      const v = tr["고객반응"];
      if (v) reactionCount[v] = (reactionCount[v] || 0) + 1;
    });
    const reactionOrder = ["매우 만족", "만족", "보통", "불만족"];
    const reactionEntries = reactionOrder
      .map(k => [k, reactionCount[k] || 0] as [string, number])
      .filter(([, c]) => c > 0);
    const totalReaction = reactionEntries.reduce((s, [, c]) => s + c, 0);

    const returnDiscomfortCount: Record<string, number> = {};
    periodConsultations
      .filter(c => c.answers["방문유형"] === "재방문" || c.answers["방문유형"] === "return")
      .forEach(c => {
        const v = c.answers["불편요소"];
        if (v && v !== "none" && v !== "없음") {
          v.split(",").forEach(item => {
            const key = t("discomfort", item.trim()) || item.trim();
            if (key) returnDiscomfortCount[key] = (returnDiscomfortCount[key] || 0) + 1;
          });
        }
      });
    const returnDiscomfortEntries = Object.entries(returnDiscomfortCount).sort((a, b) => b[1] - a[1]);

    // bar chart helper
    const BarRow = ({ label, count, max, pct, suffix = "" }: { label: string; count: number; max: number; pct?: number; suffix?: string }) => (
      <div className="mb-3 last:mb-0">
        <div className="flex justify-between text-xs mb-1.5">
          <span className="text-acti-dark-text">{label}</span>
          <span className="text-acti-dark-secondary">{count}{suffix} {pct !== undefined ? `(${pct}%)` : ""}</span>
        </div>
        <div className="h-2 bg-acti-dark-border rounded-full relative overflow-hidden">
          <div className="absolute top-0 left-0 h-full bg-acti-accent rounded-full transition-all"
            style={{ width: `${max > 0 ? Math.round((count / max) * 100) : 0}%` }} />
        </div>
      </div>
    );

    // Recharts 데이터 준비
    // 1. 시술 타입 파이 차트 (consultations 기반)
    const surveyTypePieData = (() => {
      const counts: Record<string, number> = {};
      periodConsultations.forEach(c => {
        const raw = c.answers["설문타입"] || c.answers["surveyType"] || "general";
        counts[raw] = (counts[raw] || 0) + 1;
      });
      const typeNames: Record<string, string> = { perm: "펌", color: "컬러", mens: "남성", womens: "여성", general: "일반" };
      return Object.entries(counts).map(([k, v]) => ({ name: typeNames[k] || k, value: v, color: SURVEY_TYPE_COLORS[k] || SURVEY_TYPE_COLORS.general }));
    })();

    // 2. 만족도 트렌드 (월별 — always show all-time trend)
    const satisfactionTrendData = (() => {
      const monthMap: Record<string, { sum: number; count: number }> = {};
      reviews.forEach(r => {
        const d = parseKoreanDate(r["작성시간"]);
        if (!d) return;
        const key = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}`;
        if (!monthMap[key]) monthMap[key] = { sum: 0, count: 0 };
        const v = Number(r["전체만족도"]);
        if (v > 0) { monthMap[key].sum += v; monthMap[key].count++; }
      });
      return Object.entries(monthMap).sort(([a], [b]) => a.localeCompare(b)).slice(-6).map(([month, { sum, count }]) => ({
        month: month.slice(5) + "월",
        avg: count > 0 ? parseFloat((sum / count).toFixed(1)) : 0,
      }));
    })();

    // 3. 인기 키워드 바 차트
    const keywordBarData = (() => {
      const kwCount: Record<string, number> = {};
      periodConsultations.forEach(c => {
        ["원하는느낌", "목적", "우선순위"].forEach(field => {
          const val = c.answers[field];
          if (val) {
            val.split(",").forEach(v => {
              const k = fieldLabels[v.trim()] || v.trim();
              if (k && k !== "없음") kwCount[k] = (kwCount[k] || 0) + 1;
            });
          }
        });
      });
      return Object.entries(kwCount).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([name, value]) => ({ name, value }));
    })();

    return (
      <div className="space-y-8">
        {/* 기간 선택 탭 */}
        <div>
          <p className="text-sm font-semibold text-acti-dark-text mb-3">기간 선택</p>
          <div className="flex gap-2 flex-wrap">
            {(["today", "yesterday", "3days", "weekly", "monthly"] as const).map(p => {
              const labels = { today: "오늘", yesterday: "어제", "3days": "3일", weekly: "주간", monthly: "월간" };
              return (
                <button key={p} onClick={() => setReportPeriod(p)}
                  className={`px-3 py-1.5 text-xs rounded-lg transition-colors ${
                    reportPeriod === p
                      ? "bg-acti-accent text-white"
                      : "border border-acti-dark-border text-acti-dark-secondary"
                  }`}>
                  {labels[p]}
                </button>
              );
            })}
          </div>
        </div>

        {/* 월 선택 (월간 기간일 때만 표시) */}
        {reportPeriod === "monthly" && (
        <div>
          <p className="text-sm font-semibold text-acti-dark-text mb-3">리포트 월</p>
          <p className="text-2xl font-bold text-acti-accent mb-4">{koreanMonthLabel}</p>
          <div className="flex gap-2 flex-wrap">
            {monthOptions.map(opt => (
              <button key={opt.value} onClick={() => setReportMonth(opt.value)}
                className={`px-3 py-1.5 text-xs rounded-lg transition-colors ${
                  reportMonth === opt.value
                    ? "bg-acti-accent text-white"
                    : "border border-acti-dark-border text-acti-dark-secondary"
                }`}>
                {opt.label}
              </button>
            ))}
          </div>
          <div className="mt-3 flex items-center gap-2">
            <span className="text-xs text-acti-dark-secondary">연도:</span>
            <button onClick={() => setReportMonth(`${year - 1}-${String(month).padStart(2, "0")}`)}
              className="px-3 py-1 text-xs border border-acti-dark-border text-acti-dark-secondary rounded-lg">{year - 1}년</button>
            <button onClick={() => setReportMonth(`${year + 1}-${String(month).padStart(2, "0")}`)}
              className="px-3 py-1 text-xs border border-acti-dark-border text-acti-dark-secondary rounded-lg">{year + 1}년</button>
          </div>
        </div>
        )}

        {/* 핵심 지표 */}
        <div className="grid grid-cols-2 gap-3">
          <div className="bg-acti-dark-surface rounded-xl p-4">
            <p className="text-xs text-acti-dark-secondary mb-2">기간 고객</p>
            <p className="text-2xl font-bold text-acti-accent">{totalCustomers}<span className="text-xs text-acti-dark-secondary font-normal ml-1">명</span></p>
          </div>
          <div className="bg-acti-dark-surface rounded-xl p-4">
            <p className="text-xs text-acti-dark-secondary mb-2">신규 / 재방문</p>
            <p className="text-2xl font-bold text-acti-accent">
              {newCustomers}<span className="text-xs text-acti-dark-secondary font-normal mx-1">/</span>{returnCustomers}
            </p>
            <p className="text-xs text-acti-dark-secondary mt-1">신규 {totalCustomers > 0 ? Math.round((newCustomers / totalCustomers) * 100) : 0}%</p>
          </div>
          <div className="bg-acti-dark-surface rounded-xl p-4">
            <p className="text-xs text-acti-dark-secondary mb-2">총 매출</p>
            {formattedRevenue ? (
              <p className="text-2xl font-bold text-acti-accent">{formattedRevenue}<span className="text-xs text-acti-dark-secondary font-normal ml-1">원</span></p>
            ) : <p className="text-sm text-acti-dark-secondary mt-1">데이터 없음</p>}
          </div>
          <div className="bg-acti-dark-surface rounded-xl p-4">
            <p className="text-xs text-acti-dark-secondary mb-2">객단가</p>
            {avgPerCustomer ? (
              <p className="text-2xl font-bold text-acti-accent">{avgPerCustomer.toLocaleString()}<span className="text-xs text-acti-dark-secondary font-normal ml-1">원</span></p>
            ) : <p className="text-sm text-acti-dark-secondary mt-1">데이터 없음</p>}
          </div>
          <div className="bg-acti-dark-surface rounded-xl p-4">
            <p className="text-xs text-acti-dark-secondary mb-2">평균 만족도</p>
            {avgSatisfaction ? (
              <p className="text-2xl font-bold text-acti-accent">{avgSatisfaction}<span className="text-xs text-acti-dark-secondary font-normal ml-1">/5</span></p>
            ) : <p className="text-sm text-acti-dark-secondary mt-1">데이터 없음</p>}
          </div>
          <div className="bg-acti-dark-surface rounded-xl p-4">
            <p className="text-xs text-acti-dark-secondary mb-2">기대 일치도</p>
            {avgMatch ? (
              <p className="text-2xl font-bold text-acti-accent">{avgMatch}<span className="text-xs text-acti-dark-secondary font-normal ml-1">/5</span></p>
            ) : <p className="text-sm text-acti-dark-secondary mt-1">데이터 없음</p>}
          </div>
        </div>

        {/* Recharts: 시술 타입 파이 차트 */}
        {surveyTypePieData.length > 0 && (
          <div>
            <p className="text-sm font-semibold text-acti-dark-text mb-4">시술 타입 분포</p>
            <div className="bg-acti-dark-surface rounded-xl p-4">
              <ResponsiveContainer width="100%" height={200}>
                <PieChart>
                  <Pie data={surveyTypePieData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={70} label={({ name, percent }) => `${name} ${Math.round((percent || 0) * 100)}%`}>
                    {surveyTypePieData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value) => [`${value}명`, ""]} contentStyle={{ backgroundColor: "#1C1F26", border: "1px solid #2a2e3a", borderRadius: "8px", fontSize: "12px" }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}

        {/* Recharts: 만족도 트렌드 */}
        {satisfactionTrendData.length > 1 && (
          <div>
            <p className="text-sm font-semibold text-acti-dark-text mb-4">만족도 트렌드</p>
            <div className="bg-acti-dark-surface rounded-xl p-4">
              <ResponsiveContainer width="100%" height={200}>
                <LineChart data={satisfactionTrendData}>
                  <XAxis dataKey="month" tick={{ fill: "#8A9BB0", fontSize: 11 }} axisLine={false} tickLine={false} />
                  <YAxis domain={[1, 5]} tick={{ fill: "#8A9BB0", fontSize: 11 }} axisLine={false} tickLine={false} />
                  <Tooltip formatter={(value) => [value, "평균 만족도"]} contentStyle={{ backgroundColor: "#1C1F26", border: "1px solid #2a2e3a", borderRadius: "8px", fontSize: "12px" }} />
                  <Line type="monotone" dataKey="avg" stroke="#A8C4E0" strokeWidth={2} dot={{ fill: "#A8C4E0", r: 4 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}

        {/* Recharts: 인기 키워드 */}
        {keywordBarData.length > 0 && (
          <div>
            <p className="text-sm font-semibold text-acti-dark-text mb-4">인기 스타일 키워드</p>
            <div className="bg-acti-dark-surface rounded-xl p-4">
              <ResponsiveContainer width="100%" height={Math.max(180, keywordBarData.length * 30)}>
                <BarChart data={keywordBarData} layout="vertical" margin={{ left: 8, right: 16 }}>
                  <XAxis type="number" tick={{ fill: "#8A9BB0", fontSize: 11 }} axisLine={false} tickLine={false} />
                  <YAxis type="category" dataKey="name" tick={{ fill: "#8A9BB0", fontSize: 11 }} axisLine={false} tickLine={false} width={80} />
                  <Tooltip formatter={(value) => [`${value}명`, ""]} contentStyle={{ backgroundColor: "#1C1F26", border: "1px solid #2a2e3a", borderRadius: "8px", fontSize: "12px" }} />
                  <Bar dataKey="value" fill="#A8C4E0" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}

        {/* 시술 종류 비율 */}
        <div>
          <p className="text-sm font-semibold text-acti-dark-text mb-4">시술 종류</p>
          {treatTypeEntries.length === 0 ? (
            <p className="text-sm text-acti-dark-secondary">데이터 없음</p>
          ) : treatTypeEntries.map(([label, count]) => {
            const total = treatTypeEntries.reduce((s, [, c]) => s + c, 0);
            const pct = total > 0 ? Math.round((count / total) * 100) : 0;
            return <BarRow key={label} label={label} count={count} max={maxTreatType} pct={pct} suffix="건" />;
          })}
        </div>

        {/* 시술 트렌드 */}
        {(() => {
          const combCount: Record<string, number> = {};
          periodTreatments.forEach(tr => {
            const val = (tr["시술종류"] || "").trim();
            if (!val) return;
            const sorted = val.split(",").map(s => s.trim()).filter(Boolean).sort().join("+");
            if (sorted) combCount[sorted] = (combCount[sorted] || 0) + 1;
          });
          const combEntries = Object.entries(combCount).sort((a, b) => b[1] - a[1]).slice(0, 8);
          const totalComb = combEntries.reduce((s, [, c]) => s + c, 0);

          const ageOrderAll = ["10대", "20대", "30대", "40대", "50대 이상"];
          const ageTreatMap: Record<string, Record<string, number>> = {};
          periodConsultations.forEach(c => {
            const age = c.answers["연령대"];
            if (!age) return;
            const trec = periodTreatments.find(tr => tr["고객명"] === c.userName);
            if (!trec || !trec["시술종류"]) return;
            if (!ageTreatMap[age]) ageTreatMap[age] = {};
            trec["시술종류"].split(",").forEach(p => {
              const key = p.trim();
              if (key) ageTreatMap[age][key] = (ageTreatMap[age][key] || 0) + 1;
            });
          });
          const ageWithData = ageOrderAll.filter(a => ageTreatMap[a] && Object.keys(ageTreatMap[a]).length > 0);

          if (combEntries.length === 0) return null;
          return (
            <div>
              <p className="text-sm font-semibold text-acti-dark-text mb-4">시술 트렌드</p>
              <p className="text-xs text-acti-dark-secondary mb-3">인기 시술 조합</p>
              {combEntries.map(([combo, count]) => {
                const pct = totalComb > 0 ? Math.round((count / totalComb) * 100) : 0;
                const maxComb = combEntries[0][1];
                return <BarRow key={combo} label={combo} count={count} max={maxComb} pct={pct} suffix="건" />;
              })}
              {ageWithData.length > 0 && (
                <div className="mt-5">
                  <p className="text-xs text-acti-dark-secondary mb-3">연령대별 시술 선호</p>
                  {ageWithData.map(age => {
                    const topTreat = Object.entries(ageTreatMap[age]).sort((a, b) => b[1] - a[1]).slice(0, 3);
                    return (
                      <div key={age} className="flex items-start gap-3 mb-2 last:mb-0">
                        <span className="text-xs text-acti-dark-secondary min-w-[40px]">{age}</span>
                        <span className="text-xs text-acti-dark-text">{topTreat.map(([k, v]) => `${k}(${v})`).join(", ")}</span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })()}

        {/* 연령대 분포 */}
        <div>
          <p className="text-sm font-semibold text-acti-dark-text mb-4">연령대 분포</p>
          {ageEntries.length === 0 ? (
            <p className="text-sm text-acti-dark-secondary">데이터 없음</p>
          ) : ageEntries.map(([label, count]) => {
            const pct = totalCustomers > 0 ? Math.round((count / totalCustomers) * 100) : 0;
            return <BarRow key={label} label={label} count={count} max={maxAge} pct={pct} suffix="명" />;
          })}
        </div>

        {/* 성별 비율 */}
        <div>
          <p className="text-sm font-semibold text-acti-dark-text mb-4">성별 비율</p>
          {genderEntries.length === 0 ? (
            <p className="text-sm text-acti-dark-secondary">데이터 없음</p>
          ) : genderEntries.map(([label, count]) => {
            const pct = totalGender > 0 ? Math.round((count / totalGender) * 100) : 0;
            return <BarRow key={label} label={label} count={count} max={totalGender} pct={pct} suffix="명" />;
          })}
        </div>

        {/* 고객 반응 분포 */}
        <div>
          <p className="text-sm font-semibold text-acti-dark-text mb-4">고객 반응</p>
          {reactionEntries.length === 0 ? (
            <p className="text-sm text-acti-dark-secondary">데이터 없음</p>
          ) : reactionEntries.map(([label, count]) => {
            const pct = totalReaction > 0 ? Math.round((count / totalReaction) * 100) : 0;
            return <BarRow key={label} label={label} count={count} max={totalReaction} pct={pct} suffix="건" />;
          })}
        </div>

        {/* 재방문 고객 불편 요소 */}
        <div>
          <p className="text-sm font-semibold text-acti-dark-text mb-4">재방문 고객 불편 요소</p>
          {returnDiscomfortEntries.length === 0 ? (
            <p className="text-sm text-acti-dark-secondary">불편 요소 없음</p>
          ) : returnDiscomfortEntries.map(([label, count], i) => (
            <div key={label} className="flex items-center gap-3 mb-2 last:mb-0">
              <span className="text-xs text-acti-dark-secondary w-4">{i + 1}</span>
              <span className="text-sm text-acti-dark-text flex-1">{label}</span>
              <span className="text-xs text-acti-dark-secondary">{count}건</span>
            </div>
          ))}
        </div>

        {/* 불만 사항 Top 3 */}
        <div>
          <p className="text-sm font-semibold text-acti-dark-text mb-4">주요 불만 사항 Top 3</p>
          {top3Complaints.length === 0 ? (
            <p className="text-sm text-acti-dark-secondary">불만 사항 없음</p>
          ) : top3Complaints.map(([label, count], i) => (
            <div key={label} className="flex items-center gap-3 mb-2 last:mb-0">
              <span className="text-xs text-acti-dark-secondary w-4">{i + 1}</span>
              <span className="text-sm text-acti-dark-text flex-1">{label}</span>
              <span className="text-xs text-acti-dark-secondary">{count}건</span>
            </div>
          ))}
        </div>

        {/* 재방문 의향 */}
        <div>
          <p className="text-sm font-semibold text-acti-dark-text mb-4">재방문 의향</p>
          {monthReviews.length === 0 ? (
            <p className="text-sm text-acti-dark-secondary">데이터 없음</p>
          ) : (
            <div className="space-y-3">
              {["꼭 올게요!", "아마도요", "잘 모르겠어요"].map(key => {
                const cnt = revisitCount[key] || 0;
                const pct = monthReviews.length > 0 ? Math.round((cnt / monthReviews.length) * 100) : 0;
                return <BarRow key={key} label={key} count={cnt} max={monthReviews.length} pct={pct} suffix="명" />;
              })}
            </div>
          )}
        </div>

        {/* 유입 경로 */}
        <div>
          <p className="text-sm font-semibold text-acti-dark-text mb-4">유입 경로 (신규)</p>
          {channelEntries.length === 0 ? (
            <p className="text-sm text-acti-dark-secondary">데이터 없음</p>
          ) : channelEntries.map(([label, count]) => (
            <BarRow key={label} label={label} count={count} max={maxChannel} suffix="명" />
          ))}
        </div>

        {/* AI 인사이트 */}
        {(() => {
          const aiInsightTitle = {
            today: "🤖 AI 오늘의 인사이트",
            yesterday: "🤖 AI 어제의 인사이트",
            "3days": "🤖 AI 3일간 인사이트",
            weekly: "🤖 AI 주간 인사이트",
            monthly: "🤖 AI 월간 인사이트",
          }[reportPeriod] || "🤖 AI 인사이트";
          return (
        <div className="bg-acti-dark-surface rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <p className="text-sm font-semibold text-acti-dark-text">{aiInsightTitle}</p>
            <button
              onClick={async () => {
                if (monthlyInsightLoading) return;
                setMonthlyInsightLoading(true);
                setMonthlyInsight(null);
                setMonthlyInsightMonth(reportMonth);
                try {
                  const res = await fetch("/api/ai/monthly-insight", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                      month,
                      year,
                      designerName: `${designer.name} ${designer.title}`,
                      consultations: periodConsultations.map(c => c.answers),
                      reviews: periodReviews,
                    }),
                  });
                  const data = await res.json();
                  if (data.insight) {
                    setMonthlyInsight(data.insight);
                  } else {
                    setMonthlyInsight({ error: "AI 분석에 실패했습니다. 다시 시도해주세요." });
                  }
                } catch {
                  setMonthlyInsight({ error: "AI 분석에 실패했습니다. 다시 시도해주세요." });
                } finally {
                  setMonthlyInsightLoading(false);
                }
              }}
              disabled={monthlyInsightLoading}
              className="text-xs px-3 py-1.5 bg-acti-accent text-white rounded-lg disabled:opacity-50 transition-opacity"
            >
              {monthlyInsightLoading ? "분석 중..." : monthlyInsightMonth === reportMonth && monthlyInsight ? "새로고침" : "생성하기"}
            </button>
          </div>

          {monthlyInsightLoading && (
            <p className="text-sm text-acti-dark-secondary animate-pulse">AI가 이번 달 데이터를 분석하고 있어요...</p>
          )}

          {!monthlyInsightLoading && monthlyInsight && monthlyInsightMonth === reportMonth && (
            <div className="space-y-3">
              {monthlyInsight.summary && (
                <div className="bg-acti-dark-bg rounded-xl p-3">
                  <p className="text-xs text-acti-dark-secondary mb-1">요약</p>
                  <p className="text-sm text-acti-dark-text leading-relaxed">{monthlyInsight.summary}</p>
                </div>
              )}
              {monthlyInsight.trends && (
                <div>
                  <p className="text-xs text-acti-dark-secondary mb-1">주요 트렌드</p>
                  <p className="text-sm text-acti-dark-text leading-relaxed">{monthlyInsight.trends}</p>
                </div>
              )}
              {monthlyInsight.strengths && (
                <div className="bg-[#F0FDF4] rounded-xl p-3">
                  <p className="text-xs text-[#166534] mb-1">잘된 점</p>
                  <p className="text-sm text-[#14532D] leading-relaxed">{monthlyInsight.strengths}</p>
                </div>
              )}
              {monthlyInsight.improvements && (
                <div className="bg-[#FEF3C7] rounded-xl p-3">
                  <p className="text-xs text-[#B45309] mb-1">개선 포인트</p>
                  <p className="text-sm text-[#92400E] leading-relaxed">{monthlyInsight.improvements}</p>
                </div>
              )}
              {monthlyInsight.nextMonthSuggestion && (
                <div className="bg-[#EFF6FF] rounded-xl p-3">
                  <p className="text-xs text-[#1D4ED8] mb-1">다음 달 제안</p>
                  <p className="text-sm text-[#1E40AF] leading-relaxed">{monthlyInsight.nextMonthSuggestion}</p>
                </div>
              )}
              {monthlyInsight.monthOverMonth && (
                <div className="bg-[#F5F3FF] rounded-xl p-3">
                  <p className="text-xs text-[#6D28D9] mb-1">전월 대비</p>
                  <p className="text-sm text-[#5B21B6] leading-relaxed">{monthlyInsight.monthOverMonth}</p>
                </div>
              )}
            </div>
          )}

          {!monthlyInsightLoading && monthlyInsight?.error && (
            <p className="text-sm text-red-400">{monthlyInsight.error}</p>
          )}

          {!monthlyInsightLoading && !monthlyInsight && (
            <p className="text-sm text-acti-dark-secondary">버튼을 눌러 이번 달 AI 인사이트를 생성해보세요</p>
          )}
        </div>
          );
        })()}
      </div>
    );
  };

  return (
    <div className="min-h-dvh bg-acti-dark-bg">
      {/* 헤더 (다운로드 버튼만) */}
      <div className="bg-acti-dark-bg border-b border-acti-dark-border sticky top-12 z-10">
        <div className="max-w-2xl mx-auto px-4">
          <div className="flex justify-end">
            {/* 다운로드 */}
            <div className="ml-auto relative flex items-center">
              <button onClick={() => setShowDownload(v => !v)}
                className="px-3 py-2 text-xs text-acti-dark-secondary hover:text-acti-dark-text transition-colors flex items-center gap-1">
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                </svg>
                다운로드
              </button>
              {showDownload && (
                <div className="absolute right-0 top-10 bg-acti-dark-surface border border-acti-dark-border rounded-xl z-50 py-1.5 min-w-[170px] shadow-lg">
                  <button onClick={handleDownloadAll}
                    className="w-full text-left px-4 py-2.5 text-xs text-acti-accent hover:bg-acti-dark-hover transition-colors font-medium">
                    전체 데이터 다운로드
                  </button>
                  <button onClick={handleDownloadMonthlyReport}
                    className="w-full text-left px-4 py-2.5 text-xs text-acti-accent hover:bg-acti-dark-hover transition-colors font-medium">
                    이번 달 리포트 다운로드
                  </button>
                  <div className="border-t border-acti-dark-border my-1" />
                  <button onClick={handleDownloadConsultations}
                    className="w-full text-left px-4 py-2.5 text-xs text-acti-dark-text hover:bg-acti-dark-hover transition-colors">
                    상담 다운로드
                  </button>
                  <button onClick={handleDownloadTreatments}
                    className="w-full text-left px-4 py-2.5 text-xs text-acti-dark-text hover:bg-acti-dark-hover transition-colors">
                    시술기록 다운로드
                  </button>
                  <button onClick={handleDownloadReviews}
                    className="w-full text-left px-4 py-2.5 text-xs text-acti-dark-text hover:bg-acti-dark-hover transition-colors">
                    리뷰 다운로드
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-2xl mx-auto px-4 py-4">

        {/* 검색/필터 (상담 탭) */}
        {tab === "list" && !selectedId && !showTreatmentForm && (
          <div className="space-y-3 mb-4">
            <input value={search} onChange={e => setSearch(e.target.value)}
              placeholder="이름 또는 전화번호 뒷자리 검색..."
              className="w-full bg-acti-dark-surface border border-acti-dark-border text-acti-dark-text py-2.5 px-4 rounded-[10px] text-sm outline-none placeholder-acti-dark-secondary" />
            <div className="flex gap-2">
              <input type="text" value={dateFilter} onChange={e => setDateFilter(e.target.value)} placeholder="날짜 (YYYY-MM-DD)"
                className="flex-1 bg-acti-dark-surface border border-acti-dark-border text-acti-dark-text py-2.5 px-4 rounded-[10px] text-sm outline-none placeholder-acti-dark-secondary" />
              {dateFilter && (
                <button onClick={() => setDateFilter("")}
                  className="px-3 py-2 border border-acti-dark-border text-xs text-acti-dark-secondary rounded-lg">초기화</button>
              )}
              <select value={sort} onChange={e => setSort(e.target.value as "latest" | "name")}
                className="bg-acti-dark-surface border border-acti-dark-border text-acti-dark-text text-sm px-3 py-2 rounded-lg outline-none">
                <option value="latest">최신순</option>
                <option value="name">이름순</option>
              </select>
            </div>
            <button onClick={() => setChurnFilter(f => !f)}
              className={`px-3 py-1.5 text-xs border rounded-lg transition-colors ${
                churnFilter
                  ? "border-acti-accent bg-acti-accent text-white"
                  : "border-acti-dark-border bg-transparent text-acti-dark-secondary"
              }`}>
              이탈 위험 고객만
              {churnRiskNames.size > 0 && <span className="ml-1.5 text-[10px]">({churnRiskNames.size})</span>}
            </button>
          </div>
        )}

        {/* QR/링크 섹션 (설정 탭에서 접근, 여기선 렌더링 안 함) */}
        {tab === "qr" && (() => {
          const unifiedUrl = `${siteUrl}/${designer.slug}`;
          const unifiedTemplate = `OO님 예약 확인되었습니다!\n방문 전 간단한 스타일 상담을 남겨주시면\n더 정확한 시술이 가능해요 ✨\n👉 ${unifiedUrl}\n${salonInfo?.displayName || salonName || "HAIO"}`;
          return (
            <div className="bg-acti-dark-surface rounded-xl p-6 space-y-6">
              {/* 통합 링크 + QR */}
              <div className="text-center">
                <h2 className="text-sm font-semibold text-acti-dark-text mb-4">고객 링크 QR</h2>
                <div className="bg-white p-6 inline-block rounded-xl mb-4">
                  <img src={`/api/qr?url=${encodeURIComponent(unifiedUrl)}`} alt="QR" className="w-48 h-48 mx-auto" />
                </div>
                <p className="text-sm text-acti-dark-secondary mb-2">고객에게 이 QR을 보여주세요</p>
                <div className="flex items-center justify-center gap-2 flex-wrap">
                  <p className="text-xs text-acti-accent break-all">{unifiedUrl}</p>
                  <button
                    onClick={async () => { await navigator.clipboard.writeText(unifiedUrl).catch(() => {}); showToast("링크가 복사되었습니다 ✓"); }}
                    className="text-xs text-acti-dark-secondary border border-acti-dark-border px-2 py-1 rounded-lg hover:bg-acti-dark-hover transition-colors shrink-0"
                  >
                    복사
                  </button>
                </div>
              </div>

              {/* 문자 템플릿 */}
              <div>
                <h2 className="text-sm font-semibold text-acti-dark-text mb-3">문자 템플릿</h2>
                <div className="bg-acti-dark-bg rounded-lg p-3 mb-2">
                  <div className="flex items-center justify-end mb-2">
                    <button
                      onClick={async () => { await navigator.clipboard.writeText(unifiedTemplate).catch(() => {}); showToast("메시지가 복사되었습니다 ✓"); }}
                      className="text-xs text-acti-dark-secondary border border-acti-dark-border px-2 py-1 rounded-lg hover:bg-acti-dark-hover transition-colors"
                    >
                      문자 복사
                    </button>
                  </div>
                  <p className="text-[11px] text-acti-dark-secondary whitespace-pre-wrap leading-relaxed">{unifiedTemplate}</p>
                </div>
              </div>
            </div>
          );
        })()}

        {/* 리포트 탭 */}
        {tab === "report" && renderReportTab()}

        {/* 시술기록 탭 */}
        {tab === "treatments" && !editingTreatment && (() => {
          const filteredTreatments = treatments.filter(tr => {
            if (treatDateFilter && extractDate(tr["기록시간"]) !== treatDateFilter) return false;
            if (treatTypeFilter) {
              const types = (tr["시술종류"] || "").split(",").map((s: string) => s.trim());
              if (!types.includes(treatTypeFilter)) return false;
            }
            return true;
          });

          const now = new Date();
          const thisMonthTreatments = treatments.filter(tr => {
            const d = parseKoreanDate(tr["기록시간"]);
            return d && d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth();
          });
          const thisMonthRevenue = thisMonthTreatments.reduce((sum, tr) => {
            const raw = (tr["결제금액"] || "").replace(/[,원\s]/g, "");
            const n = parseInt(raw, 10);
            return sum + (isNaN(n) ? 0 : n);
          }, 0);

          return (
            <div className="space-y-4">
              {/* 이번 달 요약 */}
              <div className="bg-acti-dark-surface rounded-xl p-4">
                <span className="text-sm text-acti-dark-text">이번 달 시술 <span className="font-bold text-acti-accent">{thisMonthTreatments.length}</span>건</span>
                {thisMonthRevenue > 0 && (
                  <span className="text-sm text-acti-dark-secondary ml-3">총 {thisMonthRevenue.toLocaleString()}원</span>
                )}
              </div>

              {/* 필터 */}
              <div className="space-y-3">
                <div className="flex gap-2">
                  <input type="text" value={treatDateFilter} onChange={e => setTreatDateFilter(e.target.value)} placeholder="날짜 (YYYY-MM-DD)"
                    className="flex-1 bg-acti-dark-surface border border-acti-dark-border text-acti-dark-text py-2.5 px-4 rounded-[10px] text-sm outline-none placeholder-acti-dark-secondary" />
                  {treatDateFilter && (
                    <button onClick={() => setTreatDateFilter("")}
                      className="px-3 border border-acti-dark-border text-xs text-acti-dark-secondary rounded-lg">초기화</button>
                  )}
                </div>
                <div className="flex gap-2 flex-wrap">
                  {["", ...procedureList].map(p => (
                    <button key={p || "전체"} onClick={() => setTreatTypeFilter(p)}
                      className={`px-3 py-1.5 text-xs border rounded-lg transition-colors ${
                        treatTypeFilter === p
                          ? "border-acti-accent bg-acti-accent text-white"
                          : "border-acti-dark-border bg-transparent text-acti-dark-secondary"
                      }`}>
                      {p || "전체"}
                    </button>
                  ))}
                </div>
              </div>

              {loading && (
                <div className="flex flex-col items-center justify-center py-12 gap-3">
                  <motion.div animate={{ rotate: 360 }} transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                    className="w-6 h-6 border-2 border-acti-dark-border border-t-acti-accent rounded-full" />
                  <p className="text-sm text-acti-dark-secondary">불러오는 중...</p>
                </div>
              )}
              {!loading && filteredTreatments.length === 0 && (
                <div className="text-center py-12">
                  <p className="text-sm text-acti-dark-secondary">{treatDateFilter || treatTypeFilter ? "필터 결과 없음" : "아직 시술 기록이 없어요"}</p>
                </div>
              )}
              {filteredTreatments.map((tr, i) => (
                <motion.div key={i} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }}
                  className="bg-acti-dark-surface rounded-xl p-4">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-base font-semibold text-acti-dark-text">{tr["고객명"]}</span>
                    <span className="text-xs text-acti-dark-secondary">{formatDate(tr["기록시간"])}</span>
                  </div>
                  {tr["시술종류"] && (
                    <div className="flex flex-wrap gap-1.5 mb-2">
                      {tr["시술종류"].split(",").map((p, j) => (
                        <span key={j} className="text-xs bg-acti-accent/10 text-acti-accent rounded-md px-2 py-0.5">{p.trim()}</span>
                      ))}
                    </div>
                  )}
                  <div className="text-sm text-acti-dark-secondary space-y-0.5 mb-3">
                    {tr["결제금액"] && (
                      <p><span className="text-lg font-bold text-acti-dark-text">{Number(tr["결제금액"]).toLocaleString()}</span><span className="text-xs ml-1">원</span></p>
                    )}
                    {!tr["결제금액"] && tr["금액대"] && <p>금액대 {tr["금액대"]}</p>}
                    {tr["약제메모"] && <p>약제 {tr["약제메모"]}</p>}
                    {tr["문진일치도"] && <p>상담 일치도 {tr["문진일치도"]}</p>}
                    {tr["고객반응"] && <p>고객 반응 {tr["고객반응"]}</p>}
                    {tr["다음방문주기"] && <p>다음 방문 {tr["다음방문주기"]}</p>}
                  </div>
                  <div className="flex gap-2">
                    <button onClick={() => openEditTreatment(tr)}
                      className="flex-1 py-1.5 border border-acti-dark-border text-xs text-acti-dark-secondary rounded-lg hover:bg-acti-dark-hover transition-colors">수정</button>
                    <button onClick={async () => {
                      if (!confirm("이 시술기록을 삭제하시겠습니까?")) return;
                      await fetch("/api/treatment", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ designerId: designer.id, rowIndex: tr._rowIndex ? Number(tr._rowIndex) : undefined, salonId: salonId || "acti" }) });
                      fetchData(true);
                    }}
                      className="py-1.5 px-3 border border-acti-dark-border text-xs text-acti-dark-secondary rounded-lg hover:bg-acti-dark-hover transition-colors">삭제</button>
                  </div>
                </motion.div>
              ))}
            </div>
          );
        })()}

        {/* 시술기록 수정 폼 */}
        {tab === "treatments" && editingTreatment && (
          <div className="space-y-4">
            <button onClick={() => setEditingTreatment(null)} className="text-sm text-acti-dark-secondary">이전</button>
            {treatmentFormUI(() => submitTreatment(editingTreatment._rowIndex ? Number(editingTreatment._rowIndex) : undefined), `수정 — ${editingTreatment["고객명"]}`, "수정 저장")}
          </div>
        )}

        {/* 리뷰 탭 */}
        {tab === "reviews" && (
          <div className="space-y-3">
            {loading && (
              <div className="flex flex-col items-center justify-center py-12 gap-3">
                <motion.div animate={{ rotate: 360 }} transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                  className="w-6 h-6 border-2 border-acti-dark-border border-t-acti-accent rounded-full" />
                <p className="text-sm text-acti-dark-secondary">불러오는 중...</p>
              </div>
            )}
            {!loading && reviews.length === 0 && (
              <div className="text-center py-12">
                <p className="text-sm text-acti-dark-secondary">아직 리뷰가 없어요</p>
              </div>
            )}
            {!loading && reviews.length > 0 && (() => {
              const avgRating = (reviews.reduce((s, r) => s + (Number(r["전체만족도"]) || 0), 0) / reviews.length).toFixed(1);
              const ratingDist: Record<number, number> = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
              reviews.forEach(r => {
                const v = Math.round(Number(r["전체만족도"]) || 0);
                if (v >= 1 && v <= 5) ratingDist[v] = (ratingDist[v] || 0) + 1;
              });
              const revisitYes = reviews.filter(r => r["재방문의향"] === "꼭 올게요!").length;
              const revisitPct = Math.round((revisitYes / reviews.length) * 100);
              const maxDistCount = Math.max(...Object.values(ratingDist));

              return (
                <div className="bg-acti-dark-surface rounded-xl p-5 mb-1">
                  <div className="flex items-end gap-6 mb-4">
                    <div>
                      <p className="text-4xl font-bold text-acti-accent">{avgRating}</p>
                      <p className="text-xs text-acti-dark-secondary mt-0.5">/5 평균 평점</p>
                    </div>
                    <div>
                      <p className="text-2xl font-bold text-acti-dark-text">{reviews.length}</p>
                      <p className="text-xs text-acti-dark-secondary mt-0.5">총 리뷰</p>
                    </div>
                    <div>
                      <p className="text-2xl font-bold text-acti-dark-text">{revisitPct}%</p>
                      <p className="text-xs text-acti-dark-secondary mt-0.5">재방문 의향</p>
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    {[5, 4, 3, 2, 1].map(star => {
                      const cnt = ratingDist[star] || 0;
                      const pct = maxDistCount > 0 ? Math.round((cnt / maxDistCount) * 100) : 0;
                      return (
                        <div key={star} className="flex items-center gap-2">
                          <span className="text-xs text-acti-dark-secondary w-4">{star}★</span>
                          <div className="flex-1 h-2 bg-acti-dark-border rounded-full overflow-hidden">
                            <div
                              className="h-full rounded-full transition-all bg-acti-accent"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                          <span className="text-xs text-acti-dark-secondary w-5 text-right">{cnt}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })()}
            {reviews.map((r, i) => (
              <motion.div key={i} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }}
                className="bg-acti-dark-surface rounded-xl p-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-base font-semibold text-acti-dark-text">{r["고객명"]}</span>
                  <span className="text-xs text-acti-dark-secondary">{formatDate(r["작성시간"])}</span>
                </div>
                <div className="flex items-end gap-6 mb-2">
                  <div>
                    <span className="text-2xl font-bold text-acti-accent">{r["전체만족도"]}</span>
                    <span className="text-xs text-acti-dark-secondary ml-1">/5 만족도</span>
                  </div>
                  <div>
                    <span className="text-2xl font-bold text-acti-accent">{r["기대일치도"]}</span>
                    <span className="text-xs text-acti-dark-secondary ml-1">/5 일치도</span>
                  </div>
                  <span className="text-sm text-acti-dark-secondary">{r["재방문의향"]}</span>
                </div>
                {r["불편사항"] && r["불편사항"] !== "없었어요" && (
                  <p className="text-xs text-acti-dark-secondary mb-1">불편: {r["불편사항"]}</p>
                )}
                {r["한마디"] && (
                  <p className="text-xs text-acti-dark-secondary italic">&ldquo;{r["한마디"]}&rdquo;</p>
                )}
              </motion.div>
            ))}
          </div>
        )}

        {/* 재방문 지연 고객 */}
        {tab === "list" && !selectedId && !showTreatmentForm && overdueCustomers.length > 0 && (
          <div className="bg-acti-dark-surface rounded-xl p-4 mb-4">
            <div className="flex items-center gap-2 mb-3">
              <span className="text-sm font-semibold text-acti-dark-text">재방문 지연</span>
              <span className="text-xs text-acti-dark-secondary">({overdueCustomers.length}명)</span>
            </div>
            <div className="space-y-2">
              {overdueCustomers.map((oc, i) => (
                <div key={i} className="flex items-center justify-between border-b border-acti-dark-border pb-2 last:border-0">
                  <div>
                    <span className="text-sm font-medium text-acti-dark-text">{oc.name}</span>
                    {oc.phone4 && <span className="text-xs text-acti-dark-secondary ml-2">{oc.phone4}</span>}
                    <p className="text-xs text-acti-dark-secondary mt-0.5">
                      예상 방문일 {oc.expectedDate.getFullYear()}.{String(oc.expectedDate.getMonth() + 1).padStart(2, "0")}.{String(oc.expectedDate.getDate()).padStart(2, "0")}
                    </p>
                  </div>
                  <span className="text-xs text-acti-dark-secondary">{oc.daysOverdue}일 지연</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 고객 목록 */}
        {tab === "list" && !selectedId && !showTreatmentForm && (
          <div className="space-y-3">
            {loading && (
              <div className="flex flex-col items-center justify-center py-12 gap-3">
                <motion.div animate={{ rotate: 360 }} transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                  className="w-6 h-6 border-2 border-acti-dark-border border-t-acti-accent rounded-full" />
                <p className="text-sm text-acti-dark-secondary">불러오는 중...</p>
              </div>
            )}
            {!loading && filtered.length === 0 && (
              <div className="text-center py-12">
                <p className="text-sm text-acti-dark-secondary">{search || dateFilter || churnFilter ? "검색 결과가 없어요" : "아직 상담 접수가 없어요"}</p>
                <button onClick={() => fetchData(true)} className="mt-3 text-xs text-acti-accent underline">새로고침</button>
              </div>
            )}
            {!loading && filtered.length > 0 && (() => {
              const now = new Date();
              const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
              const dayNames = ["일", "월", "화", "수", "목", "금", "토"];
              const todayLabel = `${now.getMonth() + 1}월 ${now.getDate()}일 ${dayNames[now.getDay()]}요일`;

              const todayList = filtered.filter(c => extractDate(c.createdAt) === todayStr);
              const prevList = filtered.filter(c => extractDate(c.createdAt) !== todayStr);

              // 오늘 한눈에 보기 stats
              const todayReviews = reviews.filter(r => {
                const d = parseKoreanDate(r["작성시간"]);
                return d && `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}` === todayStr;
              });
              const todayAvgRating = todayReviews.length > 0
                ? (todayReviews.reduce((s, r) => s + (Number(r["전체만족도"]) || 0), 0) / todayReviews.length).toFixed(1)
                : null;

              // 시술 타입 분포 (오늘 기준)
              const surveyTypeEmojis: Record<string, string> = { perm: "🌀", color: "🎨", mens: "👨", womens: "👩", general: "✨" };
              const surveyTypeNames: Record<string, string> = { perm: "펌", color: "컬러", mens: "남성", womens: "여성", general: "일반" };
              const typeCount: Record<string, number> = {};
              todayList.forEach(c => {
                const raw = c.answers["설문타입"] || c.answers["surveyType"] || "general";
                typeCount[raw] = (typeCount[raw] || 0) + 1;
              });
              const typeEntries = Object.entries(typeCount).sort((a, b) => b[1] - a[1]);
              const maxTypeCount = typeEntries.length > 0 ? typeEntries[0][1] : 1;

              const CustomerCard = ({ c, i }: { c: ConsultationItem; i: number }) => {
                const cardColor = getSurveyTypeColor(c.answers);
                const typeEmoji = getSurveyTypeEmoji(c.answers);
                const surveyTypeRaw = c.answers["설문타입"] || c.answers["surveyType"] || "general";
                const typeLabel = SURVEY_TYPE_COLORS[surveyTypeRaw] ? (
                  { perm: "펌 전문", color: "탈&염색", mens: "남성", womens: "여성", general: "일반" }[surveyTypeRaw] || surveyTypeRaw
                ) : "일반";
                const summaryText = generateNaturalSummary(c.answers);
                return (
                  <motion.button key={c.id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }}
                    whileTap={{ scale: 0.99 }} onClick={() => setSelectedId(c.id)}
                    className="w-full bg-acti-dark-surface rounded-xl text-left hover:bg-acti-dark-hover transition-colors overflow-hidden shadow-sm hover:shadow-md flex">
                    {/* 왼쪽 컬러 바 */}
                    <div className="w-1 flex-shrink-0 self-stretch rounded-l-xl" style={{ backgroundColor: cardColor }} />
                    <div className="flex-1 p-4">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-base font-bold text-acti-dark-text">{c.userName}</span>
                            {c.phoneLast4 && <span className="text-sm text-acti-dark-secondary">{c.phoneLast4}</span>}
                          </div>
                          <div className="flex items-center gap-1.5 mt-0.5">
                            <span className="text-sm">{typeEmoji}</span>
                            <span className="text-xs text-acti-dark-secondary">{typeLabel}</span>
                            {churnRiskNames.has(c.userName) && (
                              <span className="text-[10px] text-orange-400 font-medium">(이탈 위험)</span>
                            )}
                          </div>
                        </div>
                        <div className="flex gap-1.5 items-center flex-shrink-0 flex-wrap justify-end">
                          {c.hasTreatment && <span className="bg-[#ECFDF5] text-[#059669] rounded-md px-2 py-0.5 text-xs font-medium">완료</span>}
                          {c.hasReview && <span className="bg-acti-accent-light text-acti-accent-dark rounded-md px-2 py-0.5 text-xs font-medium">리뷰</span>}
                          {!c.hasTreatment && <span className="bg-[#FEF3C7] text-[#D97706] rounded-md px-2 py-0.5 text-xs font-medium">시술기록 미입력</span>}
                        </div>
                      </div>
                      <p className="text-xs text-acti-dark-secondary mt-1.5 truncate">{summaryText}</p>
                      <p className="text-[11px] text-acti-dark-secondary mt-1 opacity-60">{formatDate(c.createdAt)}</p>
                    </div>
                  </motion.button>
                );
              };

              return (
                <>
                  {/* 오늘의 고객 섹션 */}
                  {(todayList.length > 0 || !search) && (
                    <div>
                      <div className="flex items-baseline gap-2 mb-3">
                        <p className="text-xs text-acti-dark-secondary">{todayLabel}</p>
                      </div>

                      {/* 오늘 한눈에 보기 */}
                      <div className="bg-acti-dark-surface rounded-xl p-4 mb-3">
                        <p className="text-xs text-acti-dark-secondary mb-3">오늘 한눈에 보기</p>
                        <div className="grid grid-cols-3 gap-2 mb-4">
                          <div className="bg-acti-dark-bg rounded-xl p-3 text-center">
                            <p className="text-2xl font-bold text-acti-accent">{todayList.length}</p>
                            <p className="text-[10px] text-acti-dark-secondary mt-0.5">오늘 고객</p>
                          </div>
                          <div className="bg-acti-dark-bg rounded-xl p-3 text-center">
                            <p className="text-2xl font-bold text-acti-accent">
                              {todayAvgRating ?? <span className="text-base">—</span>}
                              {todayAvgRating && <span className="text-xs font-normal ml-0.5">⭐</span>}
                            </p>
                            <p className="text-[10px] text-acti-dark-secondary mt-0.5">평점</p>
                          </div>
                          <div className="bg-acti-dark-bg rounded-xl p-3 text-center">
                            <p className="text-2xl font-bold text-acti-accent">{todayReviews.length}</p>
                            <p className="text-[10px] text-acti-dark-secondary mt-0.5">리뷰</p>
                          </div>
                        </div>

                        {/* 시술 타입 분포 바 */}
                        {typeEntries.length > 0 && (
                          <div className="space-y-2">
                            {typeEntries.map(([type, count]) => (
                              <div key={type} className="flex items-center gap-2">
                                <span className="text-sm w-4">{surveyTypeEmojis[type] || "✨"}</span>
                                <span className="text-xs text-acti-dark-secondary w-10">{surveyTypeNames[type] || type}</span>
                                <div className="flex-1 h-2 bg-acti-dark-border rounded-full overflow-hidden">
                                  <div
                                    className="h-full rounded-full transition-all"
                                    style={{
                                      width: `${Math.round((count / maxTypeCount) * 100)}%`,
                                      backgroundColor: SURVEY_TYPE_COLORS[type] || SURVEY_TYPE_COLORS.general,
                                    }}
                                  />
                                </div>
                                <span className="text-xs text-acti-dark-secondary w-6 text-right">{count}명</span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>

                      {todayList.length === 0 ? (
                        <p className="text-sm text-acti-dark-secondary text-center py-4">오늘 접수된 상담이 없어요</p>
                      ) : (
                        <div className="space-y-2">
                          {todayList.map((c, i) => <CustomerCard key={c.id} c={c} i={i} />)}
                        </div>
                      )}
                    </div>
                  )}

                  {/* 이전 고객 섹션 */}
                  {prevList.length > 0 && (
                    <div className="mt-4">
                      <p className="text-xs text-acti-dark-secondary mb-3">이전 고객</p>
                      <div className="space-y-2">
                        {prevList.map((c, i) => <CustomerCard key={c.id} c={c} i={i} />)}
                      </div>
                    </div>
                  )}
                </>
              );
            })()}
          </div>
        )}

        {/* 고객 탭 */}
        {tab === "clients" && (() => {
          // 고객별 그룹화
          const clientMap: Record<string, { name: string; phone4: string; visits: ConsultationItem[] }> = {};
          consultations.forEach(c => {
            const key = `${c.userName}__${c.phoneLast4}`;
            if (!clientMap[key]) clientMap[key] = { name: c.userName, phone4: c.phoneLast4, visits: [] };
            clientMap[key].visits.push(c);
          });

          const allClients = Object.entries(clientMap).map(([key, val]) => {
            const sorted = [...val.visits].sort((a, b) => {
              const da = parseKoreanDate(a.createdAt);
              const db = parseKoreanDate(b.createdAt);
              return (db?.getTime() ?? 0) - (da?.getTime() ?? 0);
            });
            const lastVisit = sorted[0];
            const lastDate = lastVisit ? parseKoreanDate(lastVisit.createdAt) : null;
            const lastDateStr = lastDate
              ? `${lastDate.getFullYear()}.${String(lastDate.getMonth()+1).padStart(2,"0")}.${String(lastDate.getDate()).padStart(2,"0")}`
              : "";
            return { key, name: val.name, phone4: val.phone4, visitCount: val.visits.length, lastDateStr, visits: sorted };
          });

          const searchedClients = allClients.filter(c =>
            !clientSearch || c.name.includes(clientSearch) || c.phone4.includes(clientSearch)
          );
          const sortedClients = [...searchedClients].sort((a, b) => {
            if (clientSort === "visits") return b.visitCount - a.visitCount;
            return a.name.localeCompare(b.name, "ko");
          });

          // 선택된 고객 상세
          if (selectedClientKey) {
            const client = clientMap[selectedClientKey];
            if (!client) return <p className="text-sm text-acti-dark-secondary">고객 없음</p>;

            const sortedVisits = [...client.visits].sort((a, b) => {
              const da = parseKoreanDate(a.createdAt);
              const db = parseKoreanDate(b.createdAt);
              return (da?.getTime() ?? 0) - (db?.getTime() ?? 0);
            });

            // 스타일 DNA: 가장 많이 나온 키워드
            const keywordCount: Record<string, number> = {};
            client.visits.forEach(v => {
              const fields = ["원하는느낌", "목적", "오늘방향", "우선순위", "불편요소", "시술이력"];
              fields.forEach(f => {
                const val = v.answers[f];
                if (val && val !== "없음" && val !== "none") {
                  val.split(",").forEach(k => {
                    const translated = fieldLabels[k.trim()] || k.trim();
                    if (translated) keywordCount[translated] = (keywordCount[translated] || 0) + 1;
                  });
                }
              });
            });
            const topKeywords = Object.entries(keywordCount).sort((a, b) => b[1] - a[1]).slice(0, 5);

            const clientReviews = reviews.filter(r => r["고객명"] === client.name);
            const avgClientRating = clientReviews.length > 0
              ? (clientReviews.reduce((s, r) => s + (Number(r["전체만족도"]) || 0), 0) / clientReviews.length).toFixed(1)
              : null;

            const memo = clientMemos[selectedClientKey] || "";

            return (
              <div className="space-y-4">
                <button onClick={() => setSelectedClientKey(null)} className="text-sm text-acti-dark-secondary">이전</button>

                {/* 고객 헤더 */}
                <div className="bg-acti-dark-surface rounded-xl p-5">
                  <div className="flex items-center gap-3 mb-3">
                    <div className="w-10 h-10 rounded-full bg-acti-accent/20 flex items-center justify-center">
                      <span className="text-sm font-semibold text-acti-accent">{client.name[0] || "?"}</span>
                    </div>
                    <div>
                      <h2 className="text-base font-semibold text-acti-dark-text">{client.name}</h2>
                      <div className="flex gap-3 mt-0.5">
                        {client.phone4 && <span className="text-sm text-acti-dark-secondary">{client.phone4}</span>}
                        {avgClientRating && <span className="text-xs text-acti-dark-secondary">{avgClientRating}⭐</span>}
                      </div>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="bg-acti-dark-bg rounded-xl p-3 text-center">
                      <p className="text-2xl font-bold text-acti-accent">{client.visits.length}</p>
                      <p className="text-[10px] text-acti-dark-secondary">총 방문</p>
                    </div>
                    <div className="bg-acti-dark-bg rounded-xl p-3 text-center">
                      <p className="text-lg font-bold text-acti-dark-text">{clientReviews.length}</p>
                      <p className="text-[10px] text-acti-dark-secondary">리뷰 수</p>
                    </div>
                  </div>
                </div>

                {/* 스타일 DNA */}
                {topKeywords.length > 0 && (
                  <div className="bg-acti-dark-surface rounded-xl p-5">
                    <h3 className="text-xs text-acti-dark-secondary uppercase tracking-wide mb-3">스타일 DNA</h3>
                    <div className="flex flex-wrap gap-2">
                      {topKeywords.map(([kw, cnt]) => (
                        <span key={kw} className="text-xs px-3 py-1.5 rounded-full bg-acti-accent/10 text-acti-accent border border-acti-accent/20">
                          {kw} {cnt > 1 && <span className="text-[10px] opacity-70">×{cnt}</span>}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* 방문 타임라인 */}
                <div className="bg-acti-dark-surface rounded-xl p-5">
                  <h3 className="text-xs text-acti-dark-secondary uppercase tracking-wide mb-4">방문 타임라인</h3>
                  <div className="space-y-3">
                    {sortedVisits.map((v, idx) => {
                      const d = parseKoreanDate(v.createdAt);
                      const dateStr = d
                        ? `${d.getFullYear()}.${String(d.getMonth()+1).padStart(2,"0")}.${String(d.getDate()).padStart(2,"0")}`
                        : formatDate(v.createdAt);
                      const typeRaw = v.answers["설문타입"] || v.answers["surveyType"] || "general";
                      const typeEmoji = { perm: "🌀", color: "🎨", mens: "👨", womens: "👩", general: "✨" }[typeRaw] || "✨";
                      const rev = clientReviews.find(r => {
                        const rd = parseKoreanDate(r["작성시간"]);
                        return d && rd && Math.abs(rd.getTime() - d.getTime()) < 3 * 24 * 60 * 60 * 1000;
                      });
                      return (
                        <div key={v.id} className="flex items-start gap-3">
                          <div className="flex flex-col items-center mt-1 shrink-0">
                            <div className="w-2 h-2 rounded-full bg-acti-accent" />
                            {idx < sortedVisits.length - 1 && <div className="w-px flex-1 bg-acti-dark-border mt-1" style={{ minHeight: "20px" }} />}
                          </div>
                          <div className="flex-1 pb-2">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="text-xs font-medium text-acti-dark-text">{idx + 1}차</span>
                              <span className="text-xs text-acti-dark-secondary">{dateStr}</span>
                              <span className="text-sm">{typeEmoji}</span>
                            </div>
                            <div className="flex gap-2 mt-1 flex-wrap">
                              {v.answers["오늘방향"] && (
                                <span className="text-xs text-acti-dark-secondary">{t("todayGoal", v.answers["오늘방향"])}</span>
                              )}
                              {rev?.["전체만족도"] && (
                                <span className="text-xs text-acti-dark-secondary">만족도 {rev["전체만족도"]}/5</span>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* 디자이너 메모 */}
                <div className="bg-acti-dark-surface rounded-xl p-5">
                  <h3 className="text-xs text-acti-dark-secondary uppercase tracking-wide mb-3">디자이너 메모</h3>
                  <textarea
                    value={memo}
                    onChange={e => saveClientMemo(selectedClientKey, e.target.value)}
                    placeholder="이 고객에 대한 메모를 남겨보세요..."
                    rows={4}
                    className="w-full bg-acti-dark-bg border border-acti-dark-border text-acti-dark-text py-2.5 px-3 text-sm outline-none rounded-xl placeholder-acti-dark-secondary resize-none"
                  />
                </div>
              </div>
            );
          }

          return (
            <div className="space-y-4">
              {/* 검색 + 정렬 */}
              <div className="flex gap-2">
                <input
                  value={clientSearch}
                  onChange={e => setClientSearch(e.target.value)}
                  placeholder="이름 또는 전화번호 검색..."
                  className="flex-1 bg-acti-dark-surface border border-acti-dark-border text-acti-dark-text py-2.5 px-4 rounded-[10px] text-sm outline-none placeholder-acti-dark-secondary"
                />
                <select
                  value={clientSort}
                  onChange={e => setClientSort(e.target.value as "visits" | "name")}
                  className="bg-acti-dark-surface border border-acti-dark-border text-acti-dark-text text-sm px-3 py-2 rounded-lg outline-none"
                >
                  <option value="visits">단골순</option>
                  <option value="name">이름순</option>
                </select>
              </div>

              {loading && (
                <div className="flex items-center justify-center py-12">
                  <motion.div animate={{ rotate: 360 }} transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                    className="w-6 h-6 border-2 border-acti-dark-border border-t-acti-accent rounded-full" />
                </div>
              )}

              {!loading && sortedClients.length === 0 && (
                <p className="text-sm text-acti-dark-secondary text-center py-12">고객 없음</p>
              )}

              <div className="space-y-2">
                {sortedClients.map((c, i) => (
                  <motion.button
                    key={c.key}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.02 }}
                    whileTap={{ scale: 0.99 }}
                    onClick={() => setSelectedClientKey(c.key)}
                    className="w-full bg-acti-dark-surface rounded-xl p-4 text-left hover:bg-acti-dark-hover transition-colors"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full bg-acti-accent/20 flex items-center justify-center shrink-0">
                          <span className="text-xs font-semibold text-acti-accent">{c.name[0] || "?"}</span>
                        </div>
                        <div>
                          <p className="text-sm font-semibold text-acti-dark-text">{c.name}</p>
                          <div className="flex gap-2 mt-0.5">
                            {c.phone4 && <span className="text-xs text-acti-dark-secondary">{c.phone4}</span>}
                            {c.lastDateStr && <span className="text-xs text-acti-dark-secondary">최근 {c.lastDateStr}</span>}
                          </div>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-lg font-bold text-acti-accent">{c.visitCount}</p>
                        <p className="text-[10px] text-acti-dark-secondary">방문</p>
                      </div>
                    </div>
                  </motion.button>
                ))}
              </div>
            </div>
          );
        })()}

        {/* 고객 상세 페이지 */}
        {tab === "list" && selected && !showTreatmentForm && (
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
            <button onClick={() => setSelectedId(null)} className="text-sm text-acti-dark-secondary">이전</button>

            {/* 고객 헤더 */}
            <div className="bg-acti-dark-surface rounded-xl p-5">
              <div className="flex items-center gap-3 mb-2">
                <div className="w-10 h-10 rounded-full bg-acti-accent/20 flex items-center justify-center">
                  <span className="text-sm font-semibold text-acti-accent">{selected.userName[0] || "?"}</span>
                </div>
                <div>
                  <h2 className="text-base font-semibold text-acti-dark-text">{selected.userName}</h2>
                  <div className="flex items-center gap-3 mt-0.5">
                    {selected.phoneLast4 && <span className="text-sm text-acti-dark-secondary">{selected.phoneLast4}</span>}
                    <span className="text-xs text-acti-dark-secondary">{formatDate(selected.createdAt)}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* 브리핑 카드 */}
            {(() => {
              const a = selected.answers;
              const summary = generateNaturalSummary(a);

              // 원하는 시술
              const wantedParts: string[] = [];
              if (a["오늘방향"]) {
                const raw = a["오늘방향"];
                const translated = t("todayGoal", raw);
                wantedParts.push(translated !== raw ? translated : toKorean(raw));
              }
              if (a["스타일설명"]) wantedParts.push(a["스타일설명"].slice(0, 40));
              if (a["목적"]) {
                const raw = a["목적"];
                const translated = t("goal", raw);
                wantedParts.push(translated !== raw ? translated : toKorean(raw));
              }
              const wanted = wantedParts.join(" / ");

              // 걱정/고민
              const concerns: string[] = [];
              if (a["불편요소"] && a["불편요소"] !== "없음") concerns.push(t("discomfort", a["불편요소"]));
              if (a["두피특이사항"] && a["두피특이사항"] !== "없음") concerns.push(toKorean(a["두피특이사항"]));
              if (a["어울림걱정"] === "yes" || a["어울림걱정"] === "걱정됨") concerns.push("어울림 걱정");
              const concern = concerns.join(", ");
              // 절대 싫은 것
              const hateVal = a["피할스타일"] || a["절대싫은것"] || "";

              // 현재 상태
              const stateParts: string[] = [];
              if (a["머리길이"]) stateParts.push(`길이: ${t("hairLength", a["머리길이"])}`);
              if (a["모질"]) stateParts.push(`모질: ${t("hairType", a["모질"])}`);
              const state = stateParts.join(" / ");

              const treatment = a["시술이력"] ? t("treatment", a["시술이력"]) : "";
              const message = a["전달메시지"];

              const allRows = buildBriefingRows(a, prevConsultationAnswers);

              const cardColor = getSurveyTypeColor(a);
              const changeLevel = getChangeLevel(a);

              // 헤어 정보 태그 배지용 항목
              const hairTags: string[] = [];
              if (a["머리길이"]) hairTags.push(toKorean(a["머리길이"]));
              if (a["모질"]) hairTags.push(toKorean(a["모질"]));
              if (a["시술이력"] && a["시술이력"] !== "없음" && a["시술이력"] !== "none") hairTags.push(toKorean(a["시술이력"]));
              if (a["두피특이사항"] && a["두피특이사항"] !== "없음" && a["두피특이사항"] !== "none") hairTags.push(toKorean(a["두피특이사항"]));

              return (
                <div className="bg-acti-dark-surface rounded-xl overflow-hidden">
                  {/* 상단 컬러 바 */}
                  <div className="h-1 w-full" style={{ backgroundColor: cardColor }} />

                  <div className="p-5">
                    <h3 className="text-xs text-acti-dark-secondary uppercase tracking-wide mb-4">브리핑 카드</h3>

                    {/* 핵심 요약 */}
                    <div className="rounded-xl p-4 mb-4" style={{ backgroundColor: cardColor + "18" }}>
                      <p className="text-xs mb-1" style={{ color: cardColor }}>📌 핵심 요약</p>
                      <p className="text-sm font-medium text-acti-dark-text leading-relaxed">{summary}</p>
                    </div>

                    {/* 헤어 정보 태그 배지 */}
                    {hairTags.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 mb-4">
                        {hairTags.map(tag => (
                          <span
                            key={tag}
                            className="text-xs px-2.5 py-1 rounded-full border"
                            style={{ borderColor: cardColor + "66", color: cardColor, backgroundColor: cardColor + "11" }}
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    )}

                    <div className="space-y-3">
                      {/* 원하는 시술 */}
                      {wanted && (
                        <div>
                          <p className="text-xs text-acti-dark-secondary mb-1">🎯 원하는 방향</p>
                          <p className="text-sm text-acti-dark-text">{wanted}</p>
                        </div>
                      )}

                      {/* 걱정/고민 - 경고 박스 */}
                      {concern && (
                        <div className="bg-[#FEF3C7] rounded-xl p-3">
                          <p className="text-xs text-[#B45309] mb-1">⚠️ 걱정/고민</p>
                          <p className="text-sm text-[#92400E]">{concern}</p>
                        </div>
                      )}

                      {/* 절대 싫은 것 */}
                      {hateVal && hateVal !== "없음" && hateVal !== "none" && (
                        <div className="bg-[#FEF2F2] rounded-xl p-3">
                          <p className="text-xs text-[#DC2626] mb-1">🚫 절대 싫은 것</p>
                          <p className="text-sm text-[#991B1B]">{toKorean(hateVal)}</p>
                        </div>
                      )}

                      {/* 현재 상태 */}
                      {(state || treatment) && (
                        <div>
                          <p className="text-xs text-acti-dark-secondary mb-1">📋 현재 상태</p>
                          {state && <p className="text-sm text-acti-dark-text">{state}</p>}
                          {treatment && <p className="text-sm text-acti-dark-text mt-0.5">시술이력: {treatment}</p>}
                          {avgVisitCycleWeeks !== null && (
                            <p className="text-sm text-acti-dark-text mt-0.5">방문 주기: 평균 약 {avgVisitCycleWeeks}주</p>
                          )}
                        </div>
                      )}

                      {/* 변화도 바 */}
                      {changeLevel > 0 && (
                        <div>
                          <p className="text-xs text-acti-dark-secondary mb-2">변화도</p>
                          <div className="flex gap-1">
                            {[1,2,3,4,5].map(i => (
                              <div
                                key={i}
                                className={`flex-1 h-2 rounded-full transition-colors ${i > changeLevel ? "bg-acti-dark-border" : ""}`}
                                style={i <= changeLevel ? { backgroundColor: cardColor } : undefined}
                              />
                            ))}
                          </div>
                          <p className="text-[10px] text-acti-dark-secondary mt-1">
                            {changeLevel === 1 ? "유지/정돈" : changeLevel === 2 ? "소폭 변화" : changeLevel === 3 ? "적당한 변화" : changeLevel === 4 ? "큰 변화" : "과감한 변화"}
                          </p>
                        </div>
                      )}

                      {/* 고객 메시지 */}
                      {message && (
                        <div>
                          <p className="text-xs text-acti-dark-secondary mb-1">💬 고객 메시지</p>
                          <p className="text-sm text-acti-dark-text italic">&ldquo;{message}&rdquo;</p>
                        </div>
                      )}

                      {/* 나머지 상세 항목 */}
                      {allRows.length > 0 && (
                        <details className="group">
                          <summary className="text-xs text-acti-dark-secondary cursor-pointer list-none flex items-center gap-1 mt-2">
                            <span className="group-open:hidden">▶ 전체 상담카드 보기</span>
                            <span className="hidden group-open:inline">▼ 접기</span>
                          </summary>
                          <div className="mt-3 space-y-2">
                            {allRows.map(({ label, value }) => (
                              <div key={label} className="flex items-start gap-4 border-b border-acti-dark-border pb-2 last:border-0">
                                <span className="text-xs text-acti-dark-secondary min-w-[64px] pt-0.5 uppercase tracking-wide">{label}</span>
                                <span className="text-sm text-acti-dark-text">{value}</span>
                              </div>
                            ))}
                          </div>
                        </details>
                      )}
                    </div>

                    {/* AI 분석 섹션 */}
                    {(aiAnalysisLoading || aiAnalysis) && (
                      <div className="mt-4 pt-4 border-t border-acti-dark-border">
                        <p className="text-xs text-acti-dark-secondary mb-3">🤖 AI 분석</p>
                        {aiAnalysisLoading ? (
                          <p className="text-xs text-acti-dark-secondary animate-pulse">분석 중...</p>
                        ) : aiAnalysis && (
                          <div className="space-y-2">
                            {aiAnalysis.personality && (
                              <p className="text-sm text-acti-dark-text">
                                <span className="text-xs text-acti-dark-secondary mr-1">성향</span>
                                {aiAnalysis.personality}
                              </p>
                            )}
                            {aiAnalysis.pattern && (
                              <p className="text-sm text-acti-dark-text">
                                <span className="text-xs text-acti-dark-secondary mr-1">패턴</span>
                                {aiAnalysis.pattern}
                              </p>
                            )}
                            {aiAnalysis.concern && (
                              <div className="bg-[#FEF3C7] rounded-lg p-2.5">
                                <p className="text-xs text-[#B45309] mb-0.5">주요 고민</p>
                                <p className="text-sm text-[#92400E]">{aiAnalysis.concern}</p>
                              </div>
                            )}
                            {aiAnalysis.suggestion && (
                              <div className="bg-[#EFF6FF] rounded-lg p-2.5">
                                <p className="text-xs text-[#1D4ED8] mb-0.5">시술 제안</p>
                                <p className="text-sm text-[#1E40AF]">{aiAnalysis.suggestion}</p>
                              </div>
                            )}
                            {aiAnalysis.talkingPoint && (
                              <p className="text-sm text-acti-dark-text">
                                <span className="text-xs text-acti-dark-secondary mr-1">대화 포인트</span>
                                {aiAnalysis.talkingPoint}
                              </p>
                            )}
                            {aiAnalysis.riskLevel && (
                              <div className="flex items-center gap-2">
                                <span className="text-xs text-acti-dark-secondary">이탈 위험</span>
                                <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                                  aiAnalysis.riskLevel === "high" ? "bg-red-100 text-red-700" :
                                  aiAnalysis.riskLevel === "medium" ? "bg-yellow-100 text-yellow-700" :
                                  "bg-blue-900/30 text-blue-300"
                                }`}>
                                  {aiAnalysis.riskLevel === "high" ? "높음" : aiAnalysis.riskLevel === "medium" ? "보통" : "낮음"}
                                </span>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              );
            })()}

            {/* 방문 이력 타임라인 */}
            {(() => {
              const allVisits = consultations
                .filter(c => c.userName === selected.userName && c.phoneLast4 === selected.phoneLast4)
                .sort((a, b) => {
                  const da = parseKoreanDate(a.createdAt);
                  const db = parseKoreanDate(b.createdAt);
                  return (da?.getTime() ?? 0) - (db?.getTime() ?? 0);
                });
              const totalVisits = allVisits.length;
              const isFirst = totalVisits === 1;
              const visitBadge = isFirst
                ? <span className="text-[10px] bg-acti-accent/20 text-acti-accent rounded-full px-2 py-0.5 font-medium">첫 방문</span>
                : <span className="text-[10px] bg-acti-dark-border text-acti-dark-text rounded-full px-2 py-0.5 font-medium">{totalVisits}회 방문</span>;
              return (
                <div className="bg-acti-dark-surface rounded-xl p-5">
                  <div className="flex items-center gap-2 mb-4">
                    <h3 className="text-xs text-acti-dark-secondary uppercase tracking-wide">방문 이력</h3>
                    {visitBadge}
                  </div>
                  {totalVisits <= 1 && isFirst ? (
                    <p className="text-xs text-acti-dark-secondary">첫 방문 고객입니다.</p>
                  ) : (
                    <div className="space-y-3">
                      {allVisits.map((v, idx) => {
                        const d = parseKoreanDate(v.createdAt);
                        const dateStr = d
                          ? `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, "0")}.${String(d.getDate()).padStart(2, "0")}`
                          : formatDate(v.createdAt);
                        const trec = treatments.find(tr => {
                          if (tr["고객명"] !== v.userName) return false;
                          const td = parseKoreanDate(tr["기록시간"]);
                          if (!td || !d) return false;
                          return Math.abs(td.getTime() - d.getTime()) < 3 * 24 * 60 * 60 * 1000;
                        });
                        const rev = reviews.find(r => {
                          if (r["고객명"] !== v.userName) return false;
                          const rd = parseKoreanDate(r["작성시간"]);
                          if (!rd || !d) return false;
                          return Math.abs(rd.getTime() - d.getTime()) < 3 * 24 * 60 * 60 * 1000;
                        });
                        const isCurrent = v.id === selected.id;
                        // what they wanted that visit
                        const surveyTypeParts: string[] = [];
                        if (v.answers["방문유형"]) surveyTypeParts.push(t("visitType", v.answers["방문유형"]));
                        const wantedVisit = v.answers["스타일설명"]?.slice(0, 20)
                          || (v.answers["오늘방향"] ? t("todayGoal", v.answers["오늘방향"]) : "")
                          || (v.answers["목적"] ? t("goal", v.answers["목적"]) : "");
                        return (
                          <div key={v.id} className={`flex items-start gap-3 ${isCurrent ? "opacity-100" : "opacity-60"}`}>
                            <div className="flex flex-col items-center mt-1 shrink-0">
                              <div className={`w-2 h-2 rounded-full ${isCurrent ? "bg-acti-accent" : "bg-acti-dark-border"}`} />
                              {idx < allVisits.length - 1 && <div className="w-px flex-1 bg-acti-dark-border mt-1" style={{ minHeight: "20px" }} />}
                            </div>
                            <div className="flex-1 pb-2">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="text-xs font-medium text-acti-dark-text">{idx + 1}차</span>
                                <span className="text-xs text-acti-dark-secondary">{dateStr}</span>
                                {isCurrent && <span className="text-[10px] text-acti-accent font-medium bg-acti-accent/10 rounded px-1.5 py-0.5">현재</span>}
                                {surveyTypeParts.length > 0 && (
                                  <span className="text-[10px] border border-acti-dark-border text-acti-dark-secondary rounded px-1.5 py-0.5">{surveyTypeParts.join(" ")}</span>
                                )}
                              </div>
                              <div className="flex items-center gap-2 flex-wrap mt-1">
                                {trec?.["시술종류"] && (
                                  <span className="text-xs bg-acti-accent/10 text-acti-accent rounded-md px-1.5 py-0.5">{trec["시술종류"]}</span>
                                )}
                                {wantedVisit && !trec?.["시술종류"] && (
                                  <span className="text-xs text-acti-dark-secondary">{wantedVisit}</span>
                                )}
                                {rev?.["전체만족도"] && (
                                  <span className="text-xs text-acti-dark-secondary">만족도 {rev["전체만족도"]}/5</span>
                                )}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })()}

            {/* 시술 기록 */}
            <div className="bg-acti-dark-surface rounded-xl p-5">
              <h3 className="text-xs text-acti-dark-secondary uppercase tracking-wide mb-4">시술 기록</h3>
              {selectedTreatments.length === 0 ? (
                <p className="text-sm text-acti-dark-secondary">아직 시술 기록이 없어요</p>
              ) : selectedTreatments.map((tr, i) => {
                const treatDate = parseKoreanDate(tr["기록시간"]);
                const weeksMatch = (tr["다음방문주기"] || "").match(/(\d+)/);
                const nextWeeks = weeksMatch ? parseInt(weeksMatch[1], 10) : null;
                const expectedNextDate = treatDate && nextWeeks
                  ? new Date(treatDate.getTime() + nextWeeks * 7 * 24 * 60 * 60 * 1000)
                  : null;
                const expectedDateStr = expectedNextDate
                  ? `${expectedNextDate.getFullYear()}.${String(expectedNextDate.getMonth() + 1).padStart(2, "0")}.${String(expectedNextDate.getDate()).padStart(2, "0")}`
                  : null;
                const today = new Date();
                const overdueDays = expectedNextDate
                  ? Math.floor((today.getTime() - expectedNextDate.getTime()) / (1000 * 60 * 60 * 24))
                  : null;
                const reminderMsg = expectedNextDate
                  ? `${selected?.userName || ""}님 안녕하세요! ${salonInfo?.displayName || salonName || "HAIO"} ${designer.name}입니다 :) 지난 시술 후 ${nextWeeks}주가 되어가는데, 머리 상태는 어떠세요? 다음 시술 예약 원하시면 편하게 연락주세요!`
                  : null;

                return (
                  <div key={i} className="mb-4 pb-4 border-b border-acti-dark-border last:border-0 last:mb-0 last:pb-0">
                    <span className="text-xs text-acti-dark-secondary">{formatDate(tr["기록시간"])}</span>
                    {tr["시술종류"] && (
                      <div className="flex flex-wrap gap-1.5 mt-2 mb-2">
                        {tr["시술종류"].split(",").map((p, j) => (
                          <span key={j} className="text-xs bg-acti-accent/10 text-acti-accent rounded-md px-2 py-0.5">{p.trim()}</span>
                        ))}
                      </div>
                    )}
                    <div className="text-sm text-acti-dark-secondary space-y-0.5">
                      {tr["금액대"] && <p>금액대 {tr["금액대"]}</p>}
                      {tr["결제금액"] && <p>금액 {Number(tr["결제금액"]).toLocaleString()}원</p>}
                      {tr["약제메모"] && <p>약제 {tr["약제메모"]}</p>}
                      {tr["다음방문주기"] && (
                        <div className="flex items-center gap-2 flex-wrap">
                          <p>다음 방문 {tr["다음방문주기"]}</p>
                          {expectedDateStr && overdueDays !== null && overdueDays > 0 ? (
                            <span className="text-xs text-orange-400 font-medium">재방문 지연 {overdueDays}일</span>
                          ) : expectedDateStr ? (
                            <span className="text-xs text-acti-dark-secondary">예상 재방문일: {expectedDateStr}</span>
                          ) : null}
                        </div>
                      )}
                      {tr["문진일치도"] && <p>상담 일치도 {tr["문진일치도"]}</p>}
                      {tr["고객반응"] && <p>고객반응 {tr["고객반응"]}</p>}
                      {tr["특이사항"] && <p>특이사항 {tr["특이사항"]}</p>}
                    </div>
                    {reminderMsg && expectedDateStr && (
                      <div className="mt-3 bg-acti-dark-bg rounded-xl p-3">
                        <p className="text-xs text-acti-dark-secondary uppercase tracking-wide mb-1.5">리마인더 메시지</p>
                        {overdueDays !== null && overdueDays > 0 ? (
                          <p className="text-xs text-orange-400 mb-2">재방문 {overdueDays}일 지연 (예상일: {expectedDateStr})</p>
                        ) : (
                          <p className="text-xs text-acti-dark-secondary mb-2">예상 재방문일 <span className="text-acti-dark-text">{expectedDateStr}</span></p>
                        )}
                        <p className="text-xs text-acti-dark-text whitespace-pre-wrap leading-relaxed">{reminderMsg}</p>
                        <button
                          onClick={() => {
                            if (reminderMsg) navigator.clipboard.writeText(reminderMsg);
                          }}
                          className="mt-2 text-[10px] text-acti-accent hover:text-acti-accent/80 transition-colors"
                        >
                          복사하기
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}

              {/* 시술기록 입력 버튼 */}
              <button
                onClick={() => {
                  setTreatForm({
                    procedures: [], priceRange: "", price: "", memo: "",
                    nextVisitWeeks: "6", matchLevel: "same",
                    customerReaction: "satisfied", specialNote: "",
                  });
                  setEditingTreatment(null);
                  setShowTreatmentForm(true);
                }}
                className="mt-4 w-full py-3 bg-acti-accent text-white rounded-xl text-sm font-medium hover:bg-acti-accent/90 transition-colors"
              >
                시술기록 입력
              </button>
            </div>
          </motion.div>
        )}

        {/* 고객 선택 상태에서 시술기록 입력 폼 */}
        {tab === "list" && selected && showTreatmentForm && (
          <div className="space-y-4">
            <button
              onClick={() => setShowTreatmentForm(false)}
              className="text-sm text-acti-dark-secondary hover:text-acti-dark-text transition-colors flex items-center gap-1"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="15 18 9 12 15 6"/></svg>
              이전
            </button>
            <h3 className="text-base font-semibold text-acti-dark-text">{selected.userName} 시술기록 입력</h3>
            {treatmentFormUI(() => submitTreatment(), `${selected.userName} 시술기록`, "저장")}
          </div>
        )}
      </div>
    </div>
  );
}