"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import BottomNav from "@/components/BottomNav";
import { designers } from "@/lib/designers";
import type { Designer } from "@/lib/designers";
import { findSalonForDesigner } from "@/lib/salons";
import { APP_SESSION_KEY } from "../../login/page";
import type { AppSessionData } from "../../login/page";

const SURVEY_TYPES = [
  { value: "general", label: "일반 (기본)" },
  { value: "perm", label: "펌" },
  { value: "color", label: "컬러" },
  { value: "mens", label: "남성" },
  { value: "womens", label: "여성" },
];

const SURVEY_TYPE_LABELS: Record<string, string> = {
  general: "일반",
  perm: "펌",
  color: "컬러",
  mens: "남성",
  womens: "여성",
};

function getSurveyUrl(slug: string, type?: string) {
  const base = typeof window !== "undefined" ? window.location.origin : "";
  return type && type !== "general"
    ? `${base}/${slug}?type=${type}`
    : `${base}/${slug}`;
}

function getReviewUrl(slug: string) {
  const base = typeof window !== "undefined" ? window.location.origin : "";
  return `${base}/${slug}/review`;
}

function buildMessageTemplates(designer: Designer, surveyUrl: string) {
  const link = surveyUrl;
  const name = designer.name;
  return [
    {
      label: "예약 확인 + 시술 준비",
      text: `OO님 예약 확인되었습니다!\n방문 전 간단한 스타일 상담을 남겨주시면\n더 빠르고 정확한 시술이 가능합니다 ✨\n👉 ${link}`,
    },
    {
      label: "시술 후 리뷰",
      text: `OO님 오늘 시술 감사합니다! 💇\n간단한 후기를 남겨주시면\n다음 방문 때 더 좋은 서비스를 준비합니다 ⭐\n👉 ${link}`,
    },
    {
      label: "재방문 리마인더",
      text: `OO님 안녕하세요! ${name}입니다 :)\n지난 시술 후 머리 상태는 어떠세요?\n다음 시술 예약 원하시면 편하게 연락주세요!`,
    },
    {
      label: "첫 방문 안내",
      text: `OO님 반갑습니다!\n${name}이/가 고객님의 스타일을 미리 준비합니다.\n방문 전 3분만 투자해주세요 ✨\n👉 ${link}`,
    },
  ];
}

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // 폴백
    }
  };

  return (
    <button
      onClick={handleCopy}
      className="text-xs px-3 py-1.5 rounded-lg bg-acti-dark-hover text-acti-dark-secondary hover:text-acti-dark-text transition-colors flex-shrink-0"
    >
      {copied ? "복사됨" : "복사"}
    </button>
  );
}

const OPTIONAL_QUESTIONS = [
  { key: "visitType", label: "처음 방문 여부", hint: "이전에 방문하신 적 있으세요?" },
  { key: "channel", label: "방문 경위", hint: "어떻게 알고 오셨어요?" },
  { key: "styleFeeling", label: "원하는 느낌", hint: "어떤 느낌을 원하세요?" },
  { key: "discomfort", label: "고민/불편한 점", hint: "지금 머리에서 불편하거나 고민인 게 있어요?" },
  { key: "gender", label: "성별", hint: "성별이 어떻게 되세요?" },
  { key: "ageGroup", label: "연령대", hint: "연령대가 어떻게 되세요?" },
  { key: "hairLength", label: "현재 머리 길이", hint: "지금 머리 길이가 어느 정도예요?" },
  { key: "hairType", label: "모질 (모발 상태)", hint: "머리카락 상태는 어때요?" },
  { key: "recentHistory", label: "시술 이력", hint: "최근 6개월 내 시술 이력은?" },
  { key: "scalpIssue", label: "두피/모발 특이사항", hint: "알아두면 좋을 것이 있으세요?" },
  { key: "restriction", label: "스타일 제약", hint: "스타일에 제약이 있으세요?" },
  { key: "avoidStyle", label: "절대 싫은 것", hint: "이건 절대 싫어요!" },
  { key: "message", label: "자유 메시지", hint: "마지막으로 하고 싶은 말이 있으면 자유롭게!" },
  { key: "budget", label: "예산", hint: "예산 범위가 있으세요?" },
];

export default function AppDesignerSettingsPage() {
  const router = useRouter();
  const [designer, setDesigner] = useState<Designer | null>(null);
  const [salonId, setSalonId] = useState<string>("acti");
  const [isInitializing, setIsInitializing] = useState(true);
  const [templateTab, setTemplateTab] = useState(0);

  // 기본 설문 타입 (세션에 저장)
  const [defaultSurveyType, setDefaultSurveyType] = useState("general");

  // 선택 질문 ON/OFF
  const [optionalToggles, setOptionalToggles] = useState<Record<string, boolean>>({
    visitType: false, channel: false, budget: false,
    styleFeeling: true, discomfort: true, gender: true, ageGroup: true,
    hairLength: true, hairType: true, recentHistory: true,
    scalpIssue: true, restriction: true, avoidStyle: true, message: true,
  });

  // 비밀번호 변경
  const [currentPin, setCurrentPin] = useState("");
  const [newPin, setNewPin] = useState("");
  const [confirmPin, setConfirmPin] = useState("");
  const [pwLoading, setPwLoading] = useState(false);
  const [pwError, setPwError] = useState("");
  const [pwSuccess, setPwSuccess] = useState(false);

  useEffect(() => {
    try {
      const stored = sessionStorage.getItem(APP_SESSION_KEY);
      if (stored) {
        const data: AppSessionData = JSON.parse(stored);
        if (Date.now() - data.timestamp < 8 * 60 * 60 * 1000) {
          if (data.role === "salon") {
            router.replace("/app/salon");
            return;
          }
          const d = designers[data.designerSlug];
          if (d) {
            setDesigner(d);
            setSalonId(findSalonForDesigner(data.designerSlug) || "acti");
            // 저장된 기본 설문 타입 불러오기
            const storedType = sessionStorage.getItem(`${findSalonForDesigner(data.designerSlug) || "acti"}_survey_type_${data.designerSlug}`);
            if (storedType) setDefaultSurveyType(storedType);
            // 저장된 선택 질문 설정 불러오기
            const storedToggles = sessionStorage.getItem(`${findSalonForDesigner(data.designerSlug) || "acti"}_q_toggles_${data.designerSlug}`);
            if (storedToggles) {
              try { setOptionalToggles(JSON.parse(storedToggles)); } catch { /* ignore */ }
            }
            setIsInitializing(false);
            return;
          }
        }
      }
    } catch {
      // 무시
    }
    router.replace("/app/login");
  }, [router]);

  const handleLogout = () => {
    sessionStorage.removeItem(APP_SESSION_KEY);
    router.replace("/app/login");
  };

  const handleSurveyTypeChange = (type: string) => {
    setDefaultSurveyType(type);
    if (designer) {
      sessionStorage.setItem(`${salonId}_survey_type_${designer.slug}`, type);
    }
  };

  const handleToggleQuestion = (key: string) => {
    const updated = { ...optionalToggles, [key]: !optionalToggles[key] };
    setOptionalToggles(updated);
    if (designer) {
      sessionStorage.setItem(`${salonId}_q_toggles_${designer.slug}`, JSON.stringify(updated));
      // 구글 시트에도 저장 (다른 기기 고객에게 반영)
      fetch("/api/admin/config", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ designerName: designer.name, config: updated, salonId }),
      }).catch(() => { /* 저장 실패 무시 */ });
    }
  };

  const handleChangePassword = async () => {
    if (!designer) return;
    setPwError("");
    setPwSuccess(false);

    if (currentPin.length !== 4 || newPin.length !== 4 || confirmPin.length !== 4) {
      setPwError("모든 항목을 4자리로 입력해주세요.");
      return;
    }
    if (newPin !== confirmPin) {
      setPwError("새 비밀번호가 일치하지 않습니다.");
      return;
    }
    if (currentPin === newPin) {
      setPwError("현재 비밀번호와 동일합니다.");
      return;
    }

    setPwLoading(true);
    try {
      const res = await fetch("/api/admin/setPassword", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          designer: designer.name,
          currentPassword: currentPin,
          newPassword: newPin,
          salonId,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setPwSuccess(true);
        setCurrentPin("");
        setNewPin("");
        setConfirmPin("");
      } else {
        setPwError(data.error || "비밀번호 변경에 실패했습니다.");
      }
    } catch {
      setPwError("오류가 발생했습니다. 다시 시도해주세요.");
    } finally {
      setPwLoading(false);
    }
  };

  if (isInitializing) {
    return (
      <div className="min-h-screen bg-acti-dark-bg flex items-center justify-center">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
          className="w-6 h-6 border-2 border-acti-dark-border border-t-acti-accent rounded-full"
        />
      </div>
    );
  }

  if (!designer) return null;

  const surveyUrl = getSurveyUrl(designer.slug, defaultSurveyType);
  const reviewUrl = getReviewUrl(designer.slug);
  const messageTemplates = buildMessageTemplates(designer, surveyUrl);
  void reviewUrl;

  return (
    <div className="min-h-screen bg-acti-dark-bg pb-24">
      {/* 헤더 */}
      <div className="sticky top-0 z-40 bg-acti-dark-bg border-b border-acti-dark-border">
        <div className="max-w-2xl mx-auto px-4 h-12 flex items-center">
          <span className="text-sm font-medium text-acti-dark-text">설정</span>
        </div>
      </div>

      <div className="max-w-2xl mx-auto px-4 py-6 space-y-6">

        {/* 디자이너 정보 */}
        <div className="bg-acti-dark-surface rounded-2xl p-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-acti-dark-hover flex items-center justify-center text-acti-dark-text font-medium text-sm">
              {designer.name[0]}
            </div>
            <div>
              <p className="text-sm font-medium text-acti-dark-text">{designer.name} {designer.title}</p>
              {designer.instagram && (
                <p className="text-xs text-acti-dark-secondary mt-0.5">@{designer.instagram}</p>
              )}
            </div>
          </div>
        </div>

        {/* 기본 설문 타입 */}
        <div className="bg-acti-dark-surface rounded-2xl p-5">
          <h3 className="text-xs font-medium text-acti-dark-secondary uppercase tracking-widest mb-4">기본 시술 타입</h3>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {SURVEY_TYPES.map((t) => (
              <button
                key={t.value}
                onClick={() => handleSurveyTypeChange(t.value)}
                className={`h-10 rounded-xl text-sm font-medium transition-all ${
                  defaultSurveyType === t.value
                    ? "bg-acti-accent text-white"
                    : "bg-acti-dark-hover text-acti-dark-secondary hover:text-acti-dark-text"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
          <p className="text-xs text-acti-dark-secondary mt-3">
            현재: {SURVEY_TYPE_LABELS[defaultSurveyType] ?? defaultSurveyType} 시술 타입
          </p>
        </div>

        {/* 고객 링크 (통합) */}
        <div className="bg-acti-dark-surface rounded-2xl p-5">
          <h3 className="text-xs font-medium text-acti-dark-secondary uppercase tracking-widest mb-4">고객 링크</h3>
          <div className="flex items-center gap-3 mb-4">
            <p className="text-xs text-acti-dark-text flex-1 truncate font-mono bg-acti-dark-hover rounded-lg px-3 py-2">
              {typeof window !== "undefined" ? `${window.location.origin}/${designer.slug}` : `acti-web.vercel.app/${designer.slug}`}
            </p>
            <CopyButton text={typeof window !== "undefined" ? `${window.location.origin}/${designer.slug}` : `acti-web.vercel.app/${designer.slug}`} />
          </div>
          {/* QR 코드 */}
          <div className="flex justify-center">
            <div className="bg-white p-4 rounded-xl inline-block">
              <img
                src={`/api/qr?url=${encodeURIComponent(typeof window !== "undefined" ? `${window.location.origin}/${designer.slug}` : `acti-web.vercel.app/${designer.slug}`)}`}
                alt="QR"
                className="w-40 h-40"
              />
            </div>
          </div>
        </div>

        {/* 문자 템플릿 */}
        <div className="bg-acti-dark-surface rounded-2xl p-5">
          <h3 className="text-xs font-medium text-acti-dark-secondary uppercase tracking-widest mb-4">문자 템플릿</h3>
          {/* 탭 */}
          <div className="flex gap-1 flex-wrap mb-4">
            {messageTemplates.map((tmpl, idx) => (
              <button
                key={idx}
                onClick={() => setTemplateTab(idx)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                  templateTab === idx
                    ? "bg-acti-accent text-white"
                    : "bg-acti-dark-hover text-acti-dark-secondary hover:text-acti-dark-text"
                }`}
              >
                {tmpl.label}
              </button>
            ))}
          </div>
          {/* 선택된 템플릿 */}
          <div className="bg-acti-dark-hover rounded-xl p-4 mb-3">
            <pre className="text-xs text-acti-dark-text whitespace-pre-wrap leading-relaxed font-sans">
              {messageTemplates[templateTab]?.text || ""}
            </pre>
          </div>
          <CopyButton text={messageTemplates[templateTab]?.text || ""} />
        </div>

        {/* 상담 질문 설정 */}
        <div className="bg-acti-dark-surface rounded-2xl p-5">
          <h3 className="text-xs font-medium text-acti-dark-secondary uppercase tracking-widest mb-4">✏️ 상담 질문 설정</h3>
          <p className="text-xs text-acti-dark-secondary mb-4">필수 질문 (변경 불가)</p>
          <div className="space-y-2 mb-5">
            {[{ label: "이름 + 전화번호" }, { label: "원하는 느낌" }].map(q => (
              <div key={q.label} className="flex items-center gap-3 px-3 py-2.5 bg-acti-dark-hover rounded-xl">
                <span className="text-sm text-acti-dark-secondary">✅</span>
                <span className="text-sm text-acti-dark-text">{q.label}</span>
                <span className="ml-auto text-xs text-acti-dark-secondary">필수</span>
              </div>
            ))}
          </div>
          <p className="text-xs text-acti-dark-secondary mb-3">선택 질문 (ON/OFF)</p>
          <div className="space-y-2">
            {OPTIONAL_QUESTIONS.map(q => {
              const isOn = optionalToggles[q.key] ?? false;
              return (
                <div key={q.key} className="flex items-center gap-3 px-3 py-2.5 bg-acti-dark-hover rounded-xl">
                  <div className="flex-1 min-w-0">
                    <span className={`text-sm block ${isOn ? "text-acti-dark-text" : "text-acti-dark-secondary"}`}>{q.label}</span>
                    {q.hint && (
                      <span className="text-xs text-acti-dark-secondary opacity-60 block truncate">{q.hint}</span>
                    )}
                  </div>
                  <button
                    onClick={() => handleToggleQuestion(q.key)}
                    className={`flex-shrink-0 w-10 h-5 rounded-full transition-colors relative ${isOn ? "bg-acti-accent" : "bg-acti-dark-border"}`}
                  >
                    <span
                      className={`absolute top-0.5 w-4 h-4 rounded-full bg-white transition-all ${isOn ? "left-5" : "left-0.5"}`}
                    />
                  </button>
                </div>
              );
            })}
          </div>
          <p className="text-xs text-acti-dark-secondary mt-3 opacity-60">OFF로 설정한 질문은 고객 상담 화면에서 건너뜁니다</p>
        </div>

        {/* 시술별 상담 링크 */}
        <div className="bg-acti-dark-surface rounded-2xl p-5">
          <h3 className="text-xs font-medium text-acti-dark-secondary uppercase tracking-widest mb-4">📎 시술별 상담 링크</h3>
          <div className="space-y-2">
            {[
              { label: "기본", type: null, emoji: "" },
              { label: "펌", type: "perm", emoji: "🌀" },
              { label: "컬러", type: "color", emoji: "🎨" },
              { label: "남성", type: "mens", emoji: "💇‍♂️" },
              { label: "여성", type: "womens", emoji: "💇‍♀️" },
            ].map(({ label, type, emoji }) => {
              const url = typeof window !== "undefined"
                ? (type ? `${window.location.origin}/${designer.slug}?t=${type}` : `${window.location.origin}/${designer.slug}`)
                : (type ? `acti-web.vercel.app/${designer.slug}?t=${type}` : `acti-web.vercel.app/${designer.slug}`);
              return (
                <div key={label} className="flex items-center gap-2 py-2 border-b border-acti-dark-border last:border-0">
                  <span className="text-sm w-5">{emoji}</span>
                  <span className="text-xs text-acti-dark-secondary w-10">{label}</span>
                  <p className="flex-1 text-xs text-acti-dark-text truncate font-mono">{url}</p>
                  <CopyButton text={url} />
                </div>
              );
            })}
          </div>
        </div>

        {/* 비밀번호 변경 */}
        <div className="bg-acti-dark-surface rounded-2xl p-5">
          <h3 className="text-xs font-medium text-acti-dark-secondary uppercase tracking-widest mb-4">비밀번호 변경</h3>
          <div className="space-y-3">
            <div>
              <label className="text-xs text-acti-dark-secondary mb-1.5 block">현재 비밀번호</label>
              <input
                type="tel"
                inputMode="numeric"
                pattern="[0-9]*"
                value={currentPin}
                onChange={(e) => setCurrentPin(e.target.value.replace(/\D/g, "").slice(0, 4))}
                placeholder="4자리"
                className="w-full h-11 rounded-xl bg-acti-dark-hover border border-acti-dark-border text-acti-dark-text text-sm px-4 focus:border-acti-accent focus:outline-none transition-colors"
              />
            </div>
            <div>
              <label className="text-xs text-acti-dark-secondary mb-1.5 block">새 비밀번호</label>
              <input
                type="tel"
                inputMode="numeric"
                pattern="[0-9]*"
                value={newPin}
                onChange={(e) => setNewPin(e.target.value.replace(/\D/g, "").slice(0, 4))}
                placeholder="4자리"
                className="w-full h-11 rounded-xl bg-acti-dark-hover border border-acti-dark-border text-acti-dark-text text-sm px-4 focus:border-acti-accent focus:outline-none transition-colors"
              />
            </div>
            <div>
              <label className="text-xs text-acti-dark-secondary mb-1.5 block">새 비밀번호 확인</label>
              <input
                type="tel"
                inputMode="numeric"
                pattern="[0-9]*"
                value={confirmPin}
                onChange={(e) => setConfirmPin(e.target.value.replace(/\D/g, "").slice(0, 4))}
                placeholder="4자리"
                className="w-full h-11 rounded-xl bg-acti-dark-hover border border-acti-dark-border text-acti-dark-text text-sm px-4 focus:border-acti-accent focus:outline-none transition-colors"
              />
            </div>

            <AnimatePresence>
              {pwError && (
                <motion.p
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="text-xs text-acti-dark-secondary"
                >
                  {pwError}
                </motion.p>
              )}
              {pwSuccess && (
                <motion.p
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="text-xs text-acti-success"
                >
                  비밀번호가 변경되었습니다.
                </motion.p>
              )}
            </AnimatePresence>

            <button
              onClick={handleChangePassword}
              disabled={pwLoading || currentPin.length !== 4 || newPin.length !== 4 || confirmPin.length !== 4}
              className={`w-full h-11 rounded-xl text-sm font-medium transition-all flex items-center justify-center ${
                !pwLoading && currentPin.length === 4 && newPin.length === 4 && confirmPin.length === 4
                  ? "bg-acti-accent text-white"
                  : "bg-acti-dark-hover text-acti-dark-secondary cursor-not-allowed"
              }`}
            >
              {pwLoading ? (
                <motion.div
                  animate={{ rotate: 360 }}
                  transition={{ duration: 0.8, repeat: Infinity, ease: "linear" }}
                  className="w-4 h-4 border-2 border-acti-dark-border border-t-acti-accent rounded-full"
                />
              ) : (
                "변경하기"
              )}
            </button>
          </div>
        </div>

        {/* 로그아웃 */}
        <div className="bg-acti-dark-surface rounded-2xl p-5">
          <button
            onClick={handleLogout}
            className="w-full h-11 rounded-xl text-sm font-medium text-acti-dark-secondary hover:text-acti-dark-text bg-acti-dark-hover transition-colors"
          >
            로그아웃
          </button>
        </div>

      </div>

      <BottomNav />
    </div>
  );
}
