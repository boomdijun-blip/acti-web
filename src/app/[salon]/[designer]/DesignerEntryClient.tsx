"use client";

import { useState, useEffect } from "react";
import ConsultationForm from "@/components/ConsultationForm";
import ReviewForm from "@/components/ReviewForm";
import type { Designer } from "@/lib/designers";
import type { Salon } from "@/lib/salons";

type FlowState = "landing" | "survey" | "review";

const SURVEY_TYPES = [
  { value: "perm",    label: "펌",      emoji: "🌀", color: "#FF9B71" },
  { value: "color",   label: "탈&염색", emoji: "🎨", color: "#C490E4" },
  { value: "mens",    label: "남성",    emoji: "💈", color: "#5B9BD5" },
  { value: "womens",  label: "여성",    emoji: "💇‍♀️", color: "#FF8FAB" },
  { value: "general", label: "일반",    emoji: "✂️", color: "#A8C4E0" },
];

const VALID_SURVEY_TYPES = ["general", "perm", "color", "mens", "womens"];

const DEFAULT_ACCENT = "#A8C4E0";

interface Props {
  designer: Designer;
  salon: Salon;
  initialType?: string;
}

export default function DesignerEntryClient({ designer, salon, initialType }: Props) {
  const validType = initialType && VALID_SURVEY_TYPES.includes(initialType) ? initialType : undefined;

  const [flow, setFlow] = useState<FlowState>(validType ? "survey" : "landing");
  const [selectedType] = useState<string | undefined>(validType);
  const [todayCount, setTodayCount] = useState<number | null>(null);
  const [isHoverSurvey, setIsHoverSurvey] = useState(false);
  const [isHoverReview, setIsHoverReview] = useState(false);

  // 오늘 문진 건수 가져오기
  useEffect(() => {
    if (flow !== "landing") return;
    fetch(`/api/admin?designerId=${designer.id}&salonId=${salon.id}`, { cache: "no-store" })
      .then(r => r.json())
      .then(data => {
        const consultations: Array<{ createdAt: string }> = data.consultations || [];
        const todayStr = new Date().toISOString().substring(0, 10);
        const count = consultations.filter(c => {
          if (!c.createdAt) return false;
          const m = c.createdAt.match(/(\d{4})\.(\d{1,2})\.(\d{1,2})/);
          if (!m) return false;
          const d = `${m[1]}-${m[2].padStart(2,"0")}-${m[3].padStart(2,"0")}`;
          return d === todayStr;
        }).length;
        setTodayCount(count);
      })
      .catch(() => {});
  }, [flow, designer.id, salon.id]);

  // When a specific type is passed via ?t=, use that type's color and label
  const activeTypeMeta = validType
    ? SURVEY_TYPES.find(t => t.value === validType)
    : undefined;

  const accentColor = activeTypeMeta?.color ||
    salon.theme.accentColor ||
    SURVEY_TYPES.find(t => t.value === (designer.defaultSurveyType || "general"))?.color || DEFAULT_ACCENT;

  const surveyButtonLabel = activeTypeMeta
    ? `✨ ${activeTypeMeta.label} 상담 준비하기`
    : "✨ 시술 준비하기";

  const designerInitial = designer.name[0] || "A";

  if (flow === "survey") {
    return (
      <ConsultationForm
        designer={designer}
        salonId={salon.id}
        surveyType={selectedType}
      />
    );
  }

  if (flow === "review") {
    return <ReviewForm designer={designer} salonId={salon.id} />;
  }

  // landing
  return (
    <div className="min-h-dvh bg-gradient-to-b from-blue-50 to-white flex flex-col items-center justify-center px-5">
      {/* 상단 그라디언트 바 (4px) */}
      <div
        className="fixed top-0 left-0 right-0 h-1"
        style={{
          background: `linear-gradient(90deg, ${accentColor}CC 0%, ${accentColor} 50%, ${accentColor}99 100%)`,
          height: "4px",
        }}
      />

      <div className="w-full max-w-[480px]">
        {/* 디자이너 아바타 + 이름 */}
        <div className="text-center mb-10">
          {/* 아바타 원형 */}
          <div
            className="w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-5 text-white text-3xl font-bold shadow-md"
            style={{ backgroundColor: accentColor }}
          >
            {designerInitial}
          </div>

          {/* 이름 + 스튜디오 */}
          <h1 className="text-[22px] font-bold text-[#1A1A1A]">
            {designer.name} {designer.title}
          </h1>
          <p className="mt-1 text-[13px] text-[#999] tracking-wide font-medium">
            {salon.displayName}
          </p>

          {/* 시술 타입 배지 (특정 타입 링크일 때만) */}
          {activeTypeMeta && (
            <div className="mt-3 inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[12px] font-semibold"
              style={{ backgroundColor: accentColor + "22", color: accentColor }}
            >
              <span>{activeTypeMeta.emoji}</span>
              <span>#{activeTypeMeta.label}</span>
            </div>
          )}

          {/* 인용구 */}
          <p
            className="mt-5 text-[15px] text-[#555] leading-relaxed"
            style={{ fontStyle: "italic" }}
          >
            &quot;고객님의 스타일을 미리 준비합니다&quot;
          </p>
        </div>

        {/* 버튼 */}
        <div className="flex flex-col gap-4">
          {/* 시술 준비하기 — filled card */}
          <button
            onClick={() => setFlow("survey")}
            onMouseEnter={() => setIsHoverSurvey(true)}
            onMouseLeave={() => setIsHoverSurvey(false)}
            className="w-full bg-white text-left px-6 py-5 shadow-lg hover:shadow-xl active:opacity-80 transition-all duration-200"
            style={{
              borderRadius: "16px",
              border: `2px solid ${isHoverSurvey ? accentColor : "#E5E5E5"}`,
              transform: isHoverSurvey ? "scale(1.02) translateY(-2px)" : "scale(1) translateY(0)",
              boxShadow: isHoverSurvey
                ? `0 12px 32px ${accentColor}44`
                : "0 4px 12px rgba(0,0,0,0.10)",
            }}
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[17px] font-bold text-[#1A1A1A]">
                  {surveyButtonLabel}
                </p>
                <p className="mt-1 text-[13px] text-[#999]">약 2분 · 대화형 상담</p>
              </div>
              <svg
                width="20"
                height="20"
                viewBox="0 0 20 20"
                fill="none"
                style={{ color: accentColor, flexShrink: 0 }}
              >
                <path
                  d="M7 4l6 6-6 6"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
          </button>

          {/* 시술 후기 남기기 — outline card */}
          <button
            onClick={() => setFlow("review")}
            onMouseEnter={() => setIsHoverReview(true)}
            onMouseLeave={() => setIsHoverReview(false)}
            className="w-full bg-white text-left px-6 py-5 transition-all duration-200 active:opacity-80"
            style={{
              borderRadius: "16px",
              border: `2px solid ${isHoverReview ? accentColor : "#E5E5E5"}`,
              transform: isHoverReview ? "translateY(-2px)" : "translateY(0)",
              boxShadow: isHoverReview
                ? `0 8px 24px ${accentColor}22`
                : "0 1px 4px rgba(0,0,0,0.04)",
            }}
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[17px] font-bold text-[#1A1A1A]">
                  ⭐ 시술 후기 남기기
                </p>
                <p className="mt-1 text-[13px] text-[#999]">소중한 의견 감사해요</p>
              </div>
              <svg
                width="20"
                height="20"
                viewBox="0 0 20 20"
                fill="none"
                style={{ color: "#CCC", flexShrink: 0 }}
              >
                <path
                  d="M7 4l6 6-6 6"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
          </button>
        </div>

        {/* 소셜 프루프 */}
        <div className="mt-8 text-center">
          {todayCount === null ? null : todayCount === 0 ? (
            <p className="text-[13px] text-[#AAA]">
              💬 첫 번째 상담을 남겨보세요!
            </p>
          ) : (
            <p className="text-[13px] text-[#AAA]">
              💬 오늘{" "}
              <span className="font-semibold" style={{ color: accentColor }}>
                {todayCount}명
              </span>
              이 상담을 남겼어요
            </p>
          )}
        </div>

        {/* 푸터 */}
        <p className="mt-10 text-[11px] text-[#CCC] text-center tracking-widest font-semibold">
          Powered by HAIO
        </p>
      </div>
    </div>
  );
}
