"use client";

import { motion } from "framer-motion";
import type { Question } from "@/lib/questions";

// Convert hex color to a very light background tint (15% opacity)
function hexToTint(hex: string, alpha = "26"): string {
  return hex + alpha;
}

interface Props {
  question: Question;
  value: string | string[];
  onChange: (val: string | string[]) => void;
  onNext: () => void;
  pairedValue?: string;
  onPairedChange?: (val: string) => void;
  // 본명 입력 (성/이름 분리) 전용 추가 핸들러
  lastNameValue?: string;
  firstNameValue?: string;
  onNamePartsChange?: (last: string, first: string) => void;
  accentColor?: string;
}

const DEFAULT_ACCENT = "#A8C4E0";

// 본명 검증 ───────────────────────────────────────────────
const HANGUL_ONLY = /^[가-힣]+$/;
const SUSPICIOUS_KEYWORDS = ["테스트", "test", "ai", "검증", "닉네임", "샘플", "더미", "demo"];

function isValidNamePart(s: string, min: number, max: number): boolean {
  if (!s) return false;
  if (s.length < min || s.length > max) return false;
  return HANGUL_ONLY.test(s);
}

function hasSuspiciousKeyword(full: string): boolean {
  const lower = full.toLowerCase();
  return SUSPICIOUS_KEYWORDS.some((k) => lower.includes(k));
}

export default function QuestionCard({
  question,
  value,
  onChange,
  onNext,
  pairedValue,
  onPairedChange,
  lastNameValue,
  firstNameValue,
  onNamePartsChange,
  accentColor = DEFAULT_ACCENT,
}: Props) {
  const handleSelect = (optionValue: string) => {
    if (question.type === "single") {
      onChange(optionValue);
      setTimeout(onNext, 300);
    } else if (question.type === "multi") {
      const arr = Array.isArray(value) ? [...value] : [];
      const idx = arr.indexOf(optionValue);
      if (idx >= 0) arr.splice(idx, 1);
      else arr.push(optionValue);
      onChange(arr);
    }
  };

  // Determine if "다음" button is enabled
  const textVal = (value as string) || "";
  let isNextEnabled = true;
  let hintText = "";

  if (question.type === "text" && question.required) {
    if (question.nameInput) {
      const last = (lastNameValue || "").trim();
      const first = (firstNameValue || "").trim();
      const lastOK = isValidNamePart(last, 1, 2);
      const firstOK = isValidNamePart(first, 1, 5);
      const combined = last + first;
      const suspicious = combined && hasSuspiciousKeyword(combined);
      isNextEnabled = lastOK && firstOK && combined.length >= 2 && !suspicious;
      if (!last && !first) hintText = "본명을 적어주세요";
      else if (!HANGUL_ONLY.test(last + first)) hintText = "한글로만 적어주세요";
      else if (!lastOK) hintText = "성을 1~2자로 적어주세요";
      else if (!firstOK) hintText = "이름을 1~5자로 적어주세요";
      else if (suspicious) hintText = "본명을 적어주세요 (별명/테스트 입력 불가)";
    } else if (question.id === "phoneLast4") {
      isNextEnabled = /^\d{4}$/.test(textVal);
      hintText = isNextEnabled ? "" : "4자리를 입력해주세요";
    } else {
      isNextEnabled = textVal.trim().length >= 2;
      hintText = isNextEnabled ? "" : "이름을 알려주세요 ☺️";
    }
  }

  // If there's a pairedQuestion, also validate it
  if (question.pairedQuestion?.required && question.pairedQuestion.pattern) {
    const pv = pairedValue || "";
    if (!question.pairedQuestion.pattern.test(pv)) {
      isNextEnabled = false;
    }
  }

  if (question.type === "multi") {
    isNextEnabled = Array.isArray(value) && value.length > 0;
  }

  const tintBg = hexToTint(accentColor);

  return (
    <div className="w-full">
      {question.isAiGenerated && (
        <div
          className="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-full mb-3"
          style={{ backgroundColor: accentColor + "20", color: accentColor }}
        >
          <span>✨</span>
          <span>AI 맞춤 질문</span>
        </div>
      )}
      <h2
        className="text-[22px] font-bold text-[#1A1A1A] leading-snug"
        style={question.isAiGenerated ? {
          background: `linear-gradient(135deg, #1A1A1A 0%, ${accentColor} 100%)`,
          WebkitBackgroundClip: "text",
          WebkitTextFillColor: "transparent",
          backgroundClip: "text",
        } : undefined}
      >
        {question.text}
      </h2>
      {question.subtext && (
        <p className="mt-2 text-[14px] text-[#666]">{question.subtext}</p>
      )}

      <div className="mt-6 flex flex-col gap-[10px]">
        {question.type === "text" && (
          <div className="flex flex-col gap-3">
            {question.nameInput ? (
              <div className="flex gap-2 items-center">
                <input
                  value={lastNameValue || ""}
                  onChange={(e) => {
                    const raw = e.target.value;
                    const filtered = raw.replace(/[^가-힣ㄱ-ㅎㅏ-ㅣ]/g, "").slice(0, 2);
                    onNamePartsChange?.(filtered, firstNameValue || "");
                  }}
                  inputMode="text"
                  maxLength={2}
                  placeholder="성"
                  aria-label="성"
                  className="w-[88px] bg-[#FAFAFA] border-2 border-[#E5E5E5] rounded-xl text-[#1A1A1A] text-[18px] text-center font-medium focus:outline-none focus:bg-white transition-colors py-4 px-2 placeholder:text-[#BBB]"
                  style={
                    isValidNamePart((lastNameValue || "").trim(), 1, 2)
                      ? { borderColor: accentColor }
                      : {}
                  }
                />
                <input
                  value={firstNameValue || ""}
                  onChange={(e) => {
                    const raw = e.target.value;
                    const filtered = raw.replace(/[^가-힣ㄱ-ㅎㅏ-ㅣ]/g, "").slice(0, 5);
                    onNamePartsChange?.(lastNameValue || "", filtered);
                  }}
                  inputMode="text"
                  maxLength={5}
                  placeholder="이름"
                  aria-label="이름"
                  className="flex-1 bg-[#FAFAFA] border-2 border-[#E5E5E5] rounded-xl text-[#1A1A1A] text-[18px] text-center font-medium focus:outline-none focus:bg-white transition-colors py-4 px-2 placeholder:text-[#BBB]"
                  style={
                    isValidNamePart((firstNameValue || "").trim(), 1, 5)
                      ? { borderColor: accentColor }
                      : {}
                  }
                />
              </div>
            ) : question.id === "phoneLast4" ? (
              <input
                value={textVal}
                onChange={(e) => {
                  const v = e.target.value.replace(/\D/g, "");
                  if (v.length <= 4) onChange(v);
                }}
                inputMode="numeric"
                maxLength={4}
                placeholder="예: 1234"
                className="w-full bg-[#FAFAFA] border-2 border-[#E5E5E5] rounded-xl text-[#1A1A1A] text-[16px] text-center tracking-widest focus:outline-none focus:bg-white transition-colors py-4 px-4 placeholder:text-[#999]"
                style={
                  textVal.length === 4
                    ? { borderColor: accentColor }
                    : {}
                }
              />
            ) : (
              <textarea
                value={textVal}
                onChange={(e) => onChange(e.target.value)}
                placeholder="여기에 입력해주세요..."
                className="w-full bg-[#FAFAFA] border-2 border-[#E5E5E5] rounded-xl text-[#1A1A1A] text-[16px] resize-none focus:outline-none focus:bg-white transition-colors py-4 px-4 min-h-[100px] placeholder:text-[#999]"
                style={
                  textVal.trim().length >= 2
                    ? { borderColor: accentColor }
                    : {}
                }
                rows={3}
              />
            )}
            {hintText && (
              <p className="mt-2 text-[13px] text-[#999]">{hintText}</p>
            )}

            {/* Paired question (e.g. phoneLast4 combined with name) */}
            {question.pairedQuestion && onPairedChange && (
              <div className="mt-2">
                <p className="text-[15px] font-semibold text-[#1A1A1A] mb-1">{question.pairedQuestion.text}</p>
                {question.pairedQuestion.subtext && (
                  <p className="text-[13px] text-[#999] mb-2">{question.pairedQuestion.subtext}</p>
                )}
                <input
                  value={pairedValue || ""}
                  onChange={(e) => {
                    let v = e.target.value;
                    if (question.pairedQuestion!.inputMode === "numeric") {
                      v = v.replace(/\D/g, "");
                    }
                    if (question.pairedQuestion!.maxLength && v.length > question.pairedQuestion!.maxLength) {
                      v = v.slice(0, question.pairedQuestion!.maxLength);
                    }
                    onPairedChange(v);
                  }}
                  inputMode={question.pairedQuestion.inputMode || "text"}
                  maxLength={question.pairedQuestion.maxLength}
                  placeholder={question.pairedQuestion.placeholder || ""}
                  className="w-full bg-[#FAFAFA] border-2 border-[#E5E5E5] rounded-xl text-[#1A1A1A] text-[16px] text-center tracking-widest focus:outline-none focus:bg-white transition-colors py-4 px-4 placeholder:text-[#999]"
                  style={
                    question.pairedQuestion.pattern?.test(pairedValue || "")
                      ? { borderColor: accentColor }
                      : {}
                  }
                />
                {question.pairedQuestion.required && pairedValue !== undefined && !question.pairedQuestion.pattern?.test(pairedValue) && pairedValue.length > 0 && (
                  <p className="mt-2 text-[13px] text-[#999]">4자리를 입력해주세요</p>
                )}
              </div>
            )}
          </div>
        )}

        {(question.type === "single" || question.type === "multi") &&
          question.options?.map((opt) => {
            const isSelected = question.type === "single"
              ? value === opt.value
              : Array.isArray(value) && value.includes(opt.value);

            return (
              <motion.button
                key={opt.value}
                onClick={() => handleSelect(opt.value)}
                animate={
                  isSelected
                    ? { scale: [0.97, 1.01, 1] }
                    : { scale: 1 }
                }
                transition={{ duration: 0.2, ease: "easeOut" }}
                whileTap={{ scale: 0.97 }}
                className="w-full flex items-center gap-3 text-left py-4 px-5 border-2 rounded-xl text-[16px] transition-colors duration-150"
                style={
                  isSelected
                    ? {
                        backgroundColor: tintBg,
                        borderColor: accentColor,
                        color: accentColor,
                        fontWeight: 600,
                      }
                    : {
                        backgroundColor: "#FFFFFF",
                        borderColor: "#E5E5E5",
                        color: "#333333",
                        fontWeight: 500,
                      }
                }
                onMouseEnter={(e) => {
                  if (!isSelected) {
                    e.currentTarget.style.borderColor = accentColor + "66";
                    e.currentTarget.style.backgroundColor = tintBg + "66";
                  }
                }}
                onMouseLeave={(e) => {
                  if (!isSelected) {
                    e.currentTarget.style.borderColor = "#E5E5E5";
                    e.currentTarget.style.backgroundColor = "#FFFFFF";
                  }
                }}
              >
                {/* Checkbox for multi, checkmark for single — only when selected */}
                {question.type === "multi" ? (
                  <span
                    className="flex-shrink-0 w-[22px] h-[22px] rounded-md border-2 flex items-center justify-center transition-colors"
                    style={
                      isSelected
                        ? { backgroundColor: accentColor, borderColor: accentColor }
                        : { borderColor: "#DDD", backgroundColor: "white" }
                    }
                  >
                    {isSelected && (
                      <motion.svg
                        initial={{ opacity: 0, scale: 0.5 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ duration: 0.15 }}
                        width="12"
                        height="12"
                        viewBox="0 0 14 14"
                        fill="none"
                        stroke="white"
                        strokeWidth="2.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <polyline points="2,7 5.5,10.5 12,4" />
                      </motion.svg>
                    )}
                  </span>
                ) : isSelected ? (
                  <motion.span
                    initial={{ opacity: 0, scale: 0.5 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ duration: 0.15 }}
                    className="flex-shrink-0 w-5 h-5 flex items-center justify-center"
                    style={{ color: accentColor }}
                  >
                    <svg width="16" height="16" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                      <polyline points="2,7 5.5,10.5 12,4" />
                    </svg>
                  </motion.span>
                ) : null}

                {/* Emoji + label */}
                <span>
                  {opt.emoji && <span className="mr-1.5">{opt.emoji}</span>}
                  {opt.label}
                </span>
              </motion.button>
            );
          })}

        {question.type === "multi" && (
          <motion.button
            onClick={onNext}
            disabled={!isNextEnabled}
            animate={{ opacity: isNextEnabled ? 1 : 0.5 }}
            transition={{ duration: 0.15 }}
            className="mt-2 w-full h-[52px] font-semibold text-[16px] rounded-xl transition-colors duration-150"
            style={
              isNextEnabled
                ? { backgroundColor: accentColor, color: "white" }
                : { backgroundColor: "#E5E5E5", color: "#999999" }
            }
          >
            다음
          </motion.button>
        )}

        {question.type === "text" && (
          <button
            onClick={onNext}
            disabled={!isNextEnabled}
            className="mt-2 w-full h-[52px] font-semibold text-[16px] rounded-xl transition-colors duration-150"
            style={
              isNextEnabled
                ? { backgroundColor: accentColor, color: "white" }
                : { backgroundColor: "#E5E5E5", color: "#999999" }
            }
          >
            다음
          </button>
        )}
      </div>
    </div>
  );
}
