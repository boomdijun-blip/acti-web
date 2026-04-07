"use client";

import { motion } from "framer-motion";

interface Props {
  name: string;
  visitCount: number;
  lastVisitDate: string;
  lastSummary?: string;
  lastReviewSatisfaction?: number;
  onSimilar: () => void;
  onNew: () => void;
  accentColor?: string;
}

function timeSinceLastVisit(lastVisitDate: string): string {
  if (!lastVisitDate) return "";
  // Parse date from formats like "2026.3.15. 오후 2:30" or "2026.03.15 14:30"
  const str = lastVisitDate.replace(/\.\s*/g, ".").trim();
  const ampmMatch = str.match(/(\d{4})\.(\d{1,2})\.(\d{1,2})\.?\s*(AM|PM|오전|오후)\s*(\d{1,2}):(\d{1,2})/i);
  const numMatch = str.match(/(\d{4})\.(\d{1,2})\.(\d{1,2})\.?\s*(\d{1,2}):(\d{1,2})/);
  let visitDate: Date | null = null;

  if (ampmMatch) {
    const [, y, mo, day, ampm, hStr, minStr] = ampmMatch;
    let h = parseInt(hStr, 10);
    const upper = ampm.toUpperCase();
    if ((upper === "AM" || ampm === "오전") && h === 12) h = 0;
    if ((upper === "PM" || ampm === "오후") && h !== 12) h += 12;
    visitDate = new Date(parseInt(y), parseInt(mo) - 1, parseInt(day), h, parseInt(minStr));
  } else if (numMatch) {
    const [, y, mo, day, h, minStr] = numMatch;
    visitDate = new Date(parseInt(y), parseInt(mo) - 1, parseInt(day), parseInt(h), parseInt(minStr));
  }

  if (!visitDate) return "";
  const now = new Date();
  const diffDays = Math.floor((now.getTime() - visitDate.getTime()) / (1000 * 60 * 60 * 24));

  if (diffDays < 7) return `${diffDays}일 만이시네요!`;
  if (diffDays < 14) return "1주 만이시네요!";
  if (diffDays < 21) return "2주 만이시네요!";
  if (diffDays < 28) return "3주 만이시네요!";
  const months = Math.round(diffDays / 30);
  if (months <= 1) return "한 달 만이시네요!";
  if (months <= 12) return `${months}달 만이시네요 😊`;
  const years = Math.floor(months / 12);
  return `${years}년 만이시네요 😊`;
}

export default function WelcomeBack({
  name,
  visitCount,
  lastVisitDate,
  lastSummary,
  lastReviewSatisfaction,
  onSimilar,
  onNew,
  accentColor = "#A8C4E0",
}: Props) {
  const formattedDate = lastVisitDate
    ? lastVisitDate.substring(0, 10).replace(/\./g, ".").trim()
    : "";

  const timeSince = timeSinceLastVisit(lastVisitDate);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
      className="min-h-dvh bg-white flex flex-col items-center justify-center px-5"
    >
      <div className="w-full max-w-[480px]">
        {/* 헤더 */}
        <div
          className="w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-5"
          style={{ backgroundColor: accentColor + "22" }}
        >
          <span className="text-3xl">👋</span>
        </div>

        <h1 className="text-2xl font-bold text-[#1A1A1A] text-center leading-snug">
          {name}님, 다시 오셨군요!
        </h1>

        {timeSince && (
          <p className="mt-2 text-center text-[15px] text-[#666]">
            {timeSince}
          </p>
        )}

        {/* 방문 횟수 뱃지 */}
        <div className="mt-4 flex justify-center">
          <span
            className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-[13px] font-medium"
            style={{ backgroundColor: accentColor + "1A", color: accentColor }}
          >
            <span>✨</span>
            <span>{visitCount}번째 방문</span>
          </span>
        </div>

        {/* 이전 방문 요약 카드 */}
        {lastSummary && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15, duration: 0.3 }}
            className="mt-6 p-4 rounded-2xl bg-[#F8F9FA] border border-[#EEEEEE]"
          >
            <p className="text-[13px] text-[#999] mb-1.5">지난 방문 기록</p>
            <p className="text-[15px] text-[#333] leading-relaxed">{lastSummary}</p>
            {formattedDate && (
              <p className="mt-1.5 text-[12px] text-[#BBB]">{formattedDate}</p>
            )}
          </motion.div>
        )}

        {/* 만족도 표시 */}
        {lastReviewSatisfaction && lastReviewSatisfaction > 0 && (
          <div className="mt-3 text-center text-[13px] text-[#999]">
            지난 만족도: {"⭐".repeat(Math.min(lastReviewSatisfaction, 5))}
          </div>
        )}

        {/* 버튼 영역 */}
        <div className="mt-8 space-y-3">
          <button
            onClick={onSimilar}
            className="w-full h-[56px] text-white text-[16px] font-semibold rounded-2xl transition-opacity active:opacity-80"
            style={{ backgroundColor: accentColor }}
          >
            지난번과 비슷하게
          </button>
          <button
            onClick={onNew}
            className="w-full h-[52px] border-2 bg-white text-[15px] font-medium rounded-2xl transition-colors active:bg-[#F5F5F5]"
            style={{ borderColor: accentColor, color: accentColor }}
          >
            새로운 스타일로
          </button>
        </div>

        <p className="mt-6 text-center text-[12px] text-[#CCC]">
          이전 방문 기록을 참고했어요
        </p>
      </div>
    </motion.div>
  );
}
