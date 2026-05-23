"use client";

import React, { useState, useMemo, useEffect, useRef } from "react";
import { motion } from "framer-motion";
import { useRouter } from "next/navigation";
import ProgressBar from "./ProgressBar";
import QuestionCard from "./QuestionCard";
import WelcomeBack from "./WelcomeBack";
import { allFlows, getNextFlowId } from "@/lib/questions";
import type { QuestionFlow } from "@/lib/questions";
import { getSurveyQuestions, isSpecialtyType, getEstimatedTotal } from "@/lib/surveyTemplates";
import type { Designer } from "@/lib/designers";
import { toKorean } from "@/lib/koreanMap";

interface ReturnCustomerData {
  isReturning: boolean;
  visitCount: number;
  lastVisitDate: string;
  previousAnswers?: Record<string, string>;
  allHistory?: Record<string, string>[];
}

const SURVEY_TYPE_META: Record<string, { emoji: string; color: string; name: string }> = {
  perm:    { emoji: "🌀", color: "#FF9B71", name: "펌 전문" },
  color:   { emoji: "🎨", color: "#C490E4", name: "탈&염색 전문" },
  mens:    { emoji: "💈", color: "#5B9BD5", name: "남성 전문" },
  womens:  { emoji: "💇‍♀️", color: "#FF8FAB", name: "여성 전문" },
  general: { emoji: "✂️", color: "#A8C4E0", name: "일반 상담" },
};

interface Props {
  designer: Designer;
  surveyType?: string;
  salonId?: string;
}

export default function ConsultationForm({ designer, surveyType, salonId }: Props) {
  const router = useRouter();

  // Resolve effective survey type
  const effectiveSurveyType = surveyType || designer.defaultSurveyType || "general";
  const isSpecialty = isSpecialtyType(effectiveSurveyType);

  // ── General (flow-based) state ──
  const [flowHistory, setFlowHistory] = useState<string[]>(["entry"]);
  const [questionIndex, setQuestionIndex] = useState(0);

  // ── Specialty (linear) state ──
  const [specialtyIndex, setSpecialtyIndex] = useState(0);

  // ── Shared state ──
  const [answers, setAnswers] = useState<Record<string, string | string[]>>({});
  const [isComplete, setIsComplete] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [briefing, setBriefing] = useState<{ customerType: string; coreNeed: string; concern: string; recommendation: string; tags: string[] } | null>(null);
  const [consultationId, setConsultationId] = useState<string | null>(null);
  const [showWelcome, setShowWelcome] = useState(true);
  const [showDraftPrompt, setShowDraftPrompt] = useState(false);
  const [savedDraft, setSavedDraft] = useState<Record<string, string | string[]> | null>(null);
  const [countdown, setCountdown] = useState(5);
  const [questionToggles, setQuestionToggles] = useState<Record<string, boolean> | null>(null);
  const [slideDirection, setSlideDirection] = useState<"next" | "prev">("next");
  const countdownRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // ── Returning customer state ──
  const [returnCustomerData, setReturnCustomerData] = useState<ReturnCustomerData | null>(null);
  const [showWelcomeBack, setShowWelcomeBack] = useState(false);
  const [prefillMode, setPrefillMode] = useState(false);
  const [isLookingUp, setIsLookingUp] = useState(false);

  // ── AI question state ──
  const [aiQuestions, setAiQuestions] = useState<import("@/lib/questions").Question[]>([]);
  const [aiQuestionsInserted, setAiQuestionsInserted] = useState(false);
  const [aiQuestionIndex, setAiQuestionIndex] = useState<number | null>(null); // null = not in AI phase

  const draftKey = `${salonId || "acti"}_draft_${designer.slug}_${effectiveSurveyType}`;

  // 마운트 시 localStorage에서 초안 확인 + 질문 토글 읽기 (API 우선, sessionStorage 폴백)
  useEffect(() => {
    try {
      const raw = localStorage.getItem(draftKey);
      if (raw) {
        const parsed = JSON.parse(raw) as Record<string, string | string[]>;
        if (Object.keys(parsed).length > 0) {
          setSavedDraft(parsed);
          setShowDraftPrompt(true);
        }
      }
    } catch {
      // localStorage 읽기 실패 무시
    }

    // API에서 설정 읽기 (다른 기기에서도 반영되도록)
    fetch(`/api/admin/config?designer=${encodeURIComponent(designer.name)}`)
      .then(r => r.json())
      .then((data: { config: Record<string, boolean> | null }) => {
        if (data.config) {
          setQuestionToggles(data.config);
          // sessionStorage에도 캐시
          try {
            sessionStorage.setItem(`${salonId || "acti"}_q_toggles_${designer.slug}`, JSON.stringify(data.config));
          } catch { /* 무시 */ }
        } else {
          // API에 없으면 sessionStorage 폴백
          try {
            const toggleRaw = sessionStorage.getItem(`${salonId || "acti"}_q_toggles_${designer.slug}`);
            if (toggleRaw) {
              setQuestionToggles(JSON.parse(toggleRaw) as Record<string, boolean>);
            }
          } catch { /* 무시 */ }
        }
      })
      .catch(() => {
        // API 실패 시 sessionStorage 폴백
        try {
          const toggleRaw = sessionStorage.getItem(`${salonId || "acti"}_q_toggles_${designer.slug}`);
          if (toggleRaw) {
            setQuestionToggles(JSON.parse(toggleRaw) as Record<string, boolean>);
          }
        } catch { /* 무시 */ }
      });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 완료 화면에서 카운트다운
  useEffect(() => {
    if (!isComplete) return;
    setCountdown(5);
    const timer = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    countdownRef.current = timer;
    return () => clearInterval(timer);
  }, [isComplete]);

  // countdown이 0이 되면 리다이렉트 (별도 effect로 분리하여 확실히 실행)
  useEffect(() => {
    if (isComplete && countdown === 0) {
      window.location.href = salonId ? `/${salonId}/${designer.slug}` : `/${designer.slug}`;
    }
  }, [isComplete, countdown, designer.slug, salonId]);

  // 토글로 비활성화된 질문인지 확인
  // Settings page toggle keys → question IDs mapping
  const CONFIG_TO_QUESTION_IDS: Record<string, string[]> = {
    visitType:       ["visitType"],
    channel:         ["channel"],
    hairLength:      ["hairLength"],
    hairType:        ["hairType"],
    scalpIssue:      ["scalpIssue"],
    restriction:     ["restriction"],
    message:         ["message"],
    freeText:        ["message"],
    discomfort:      ["worried", "worriedContent", "discomfortNew", "discomfortMid", "hairConcern"],
    avoidStyle:      ["avoidStyle"],
    budget:          ["budgetA", "budgetB"],
    gender:          ["gender"],
    ageGroup:        ["ageGroup"],
    recentHistory:   ["recentTreatment"],
    styleFeeling:    ["styleFeeling"],
  };

  // 기본 토글 값 (설정이 저장되지 않은 경우 사용)
  const DEFAULT_TOGGLES: Record<string, boolean> = {
    visitType: false, channel: false, budget: false,
    hairLength: true, hairType: true, scalpIssue: true, restriction: true,
    discomfort: true, avoidStyle: true, message: true,
    gender: true, ageGroup: true, recentHistory: true, styleFeeling: true,
  };

  const effectiveToggles = questionToggles || DEFAULT_TOGGLES;

  const isQuestionDisabled = React.useCallback((questionId: string): boolean => {
    // Check each config key to see if it's turned off and covers this questionId
    for (const [configKey, questionIds] of Object.entries(CONFIG_TO_QUESTION_IDS)) {
      if (questionIds.includes(questionId) && effectiveToggles[configKey] === false) {
        return true;
      }
    }
    return false;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [effectiveToggles]);

  // ── Specialty: derive current questions list reactively ──
  const specialtyQuestions = useMemo(() => {
    if (!isSpecialty) return [];
    const all = getSurveyQuestions(effectiveSurveyType, answers);
    return all.filter(q => !isQuestionDisabled(q.id));
  }, [isSpecialty, effectiveSurveyType, answers, isQuestionDisabled]);

  // Clamp specialtyIndex when question list shrinks
  const clampedSpecialtyIndex = Math.min(specialtyIndex, Math.max(0, specialtyQuestions.length - 1));

  // ── General: current flow & question ──
  const currentFlowId = flowHistory[flowHistory.length - 1];
  const currentFlow = allFlows[currentFlowId];
  // Filter disabled questions from current flow, injecting AI questions into commonFinish
  const currentFlowQuestions = useMemo(() => {
    if (!currentFlow) return [];
    let questions = currentFlow.questions.filter(q => !isQuestionDisabled(q.id));
    // Insert AI questions before avoidStyle in commonFinish flow
    if (currentFlowId === "commonFinish" && aiQuestions.length > 0) {
      const avoidIdx = questions.findIndex(q => q.id === "avoidStyle");
      if (avoidIdx >= 0) {
        questions = [...questions.slice(0, avoidIdx), ...aiQuestions, ...questions.slice(avoidIdx)];
      } else {
        const insertIdx = Math.max(0, questions.length - 2);
        questions = [...questions.slice(0, insertIdx), ...aiQuestions, ...questions.slice(insertIdx)];
      }
    }
    return questions;
  }, [currentFlow, isQuestionDisabled, currentFlowId, aiQuestions]);
  const generalCurrentQuestion = currentFlowQuestions[questionIndex];

  // ── Resolved current question (AI phase overrides) ──
  const currentQuestion = aiQuestionIndex !== null && aiQuestions[aiQuestionIndex]
    ? aiQuestions[aiQuestionIndex]
    : isSpecialty
      ? specialtyQuestions[clampedSpecialtyIndex]
      : generalCurrentQuestion;

  // 전체 질문 수 추정 (프로그레스 바용)
  // 방문한 모든 플로우의 활성 질문을 합산 + 아직 방문 안 한 플로우 예측
  const totalEstimate = useMemo(() => {
    if (isSpecialty) return getEstimatedTotal(effectiveSurveyType);
    // 이미 방문한 플로우의 질문 수 합산
    let visitedCount = 0;
    for (const fid of flowHistory) {
      const f = allFlows[fid];
      if (f) visitedCount += f.questions.filter(q => !isQuestionDisabled(q.id)).length;
    }
    // 남은 플로우 예측: 현재 플로우에서 끝까지 이어가는 경로
    // genderLength(2) + length(1) + hairDetail(4활성) + commonFinish(3활성) = 약 10개
    // 이미 방문한 것 포함, 아직 방문 안 한 필수 플로우 추가
    const mustVisitFlows = ["genderLength", "hairDetail", "commonFinish"];
    let remainingCount = 0;
    for (const fid of mustVisitFlows) {
      if (flowHistory.includes(fid)) continue; // 이미 방문했으면 스킵
      const f = allFlows[fid];
      if (f) remainingCount += f.questions.filter(q => !isQuestionDisabled(q.id)).length;
    }
    // 성별 기반 길이 플로우 (아직 방문 안 한 경우)
    const lengthFlows = ["maleLength", "femaleLength"];
    if (!lengthFlows.some(f => flowHistory.includes(f))) {
      remainingCount += 1; // 평균 1개 질문
    }
    // 분기 플로우 (아직 방문 안 한 경우) — newStyle/newExplore 등
    const branchFlows = ["newStyle", "newExplore", "newContent", "newJustTime", "newConsult", "newMaintain"];
    if (!branchFlows.some(f => flowHistory.includes(f)) && !flowHistory.includes("return1mSat")) {
      remainingCount += 2; // 평균 2개 질문
    }
    return Math.max(visitedCount + remainingCount, 1);
  }, [isSpecialty, effectiveSurveyType, isQuestionDisabled, flowHistory]);

  const answeredCount = Object.keys(answers).length;

  // 현재 스텝 번호 계산
  const currentStepNumber = useMemo(() => {
    if (isSpecialty) return clampedSpecialtyIndex + 1;
    let count = 0;
    for (let i = 0; i < flowHistory.length - 1; i++) {
      const f = allFlows[flowHistory[i]];
      if (f) count += f.questions.filter(q => !isQuestionDisabled(q.id)).length;
    }
    return count + questionIndex + 1;
  }, [isSpecialty, clampedSpecialtyIndex, flowHistory, questionIndex, isQuestionDisabled]);

  // 최신 answers를 ref로 유지 (setState 비동기 문제 해결)
  const answersRef = React.useRef(answers);
  answersRef.current = answers;

  // answers가 바뀔 때마다 localStorage에 자동저장
  useEffect(() => {
    if (Object.keys(answers).length === 0) return;
    try {
      localStorage.setItem(draftKey, JSON.stringify(answers));
    } catch {
      // localStorage 쓰기 실패 무시
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [answers]);

  const handleAnswer = (val: string | string[]) => {
    if (!currentQuestion) return;
    const updated = { ...answersRef.current, [currentQuestion.id]: val };
    answersRef.current = updated;
    setAnswers(updated);
  };

  // paired 질문(예: phoneLast4) 값 변경
  const handlePairedChange = (val: string) => {
    if (!currentQuestion?.pairedQuestion) return;
    const updated = { ...answersRef.current, [currentQuestion.pairedQuestion.id]: val };
    answersRef.current = updated;
    setAnswers(updated);
  };

  // 본명 입력(성+이름)을 answers.name + lastName + firstName 세 키에 저장
  const handleNamePartsChange = (last: string, first: string) => {
    if (!currentQuestion) return;
    const combined = (last + first).trim();
    const updated = {
      ...answersRef.current,
      [currentQuestion.id]: combined,
      lastName: last,
      firstName: first,
    };
    answersRef.current = updated;
    setAnswers(updated);
  };

  // ── Specialty navigation ──
  const specialtyGoNext = () => {
    setSlideDirection("next");
    // Recompute questions with latest answers to find correct next index
    const freshQuestions = getSurveyQuestions(effectiveSurveyType, answersRef.current).filter(q => !isQuestionDisabled(q.id));
    if (clampedSpecialtyIndex < freshQuestions.length - 1) {
      setSpecialtyIndex(clampedSpecialtyIndex + 1);
    } else if (aiQuestions.length > 0 && aiQuestionIndex === null) {
      setAiQuestionIndex(0);
    } else {
      handleSubmit();
    }
  };

  const specialtyGoBack = () => {
    setSlideDirection("prev");
    if (clampedSpecialtyIndex > 0) {
      setSpecialtyIndex(clampedSpecialtyIndex - 1);
    }
  };

  // ── General navigation ──
  // Returns the first flow ID (starting from startId) that has at least one enabled question.
  // Follows flow.next pointers to skip over fully-disabled flows.
  const findNextEnabledFlowId = React.useCallback((startId: string, currentAnswers: Record<string, string | string[]>): string | null => {
    let id: string | null = startId;
    while (id) {
      const candidateFlow: QuestionFlow | undefined = allFlows[id];
      if (!candidateFlow) break;
      const enabledQuestions = candidateFlow.questions.filter((q: { id: string }) => !isQuestionDisabled(q.id));
      if (enabledQuestions.length > 0) return id;
      // All questions in this flow are disabled — skip to its next
      const flowNext: string | undefined = candidateFlow.next;
      id = flowNext || getNextFlowId(id, currentAnswers);
    }
    return null;
  }, [isQuestionDisabled]);

  const generalGoNext = async () => {
    setSlideDirection("next");
    if (!currentFlow) return;

    const leavingNameQuestion = currentQuestion?.id === "name";

    if (leavingNameQuestion) {
      setIsLookingUp(true);
      try {
        const name = answersRef.current["name"] as string || "";
        const phone = answersRef.current["phoneLast4"] as string || "";
        if (name && phone && phone.length >= 4) {
          const res = await fetch("/api/customer/lookup", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              designerName: designer.name,
              name,
              phone,
              salonId: salonId || "acti",
            }),
          });
          const data = await res.json();
          console.log("[ACTI] Customer lookup result:", data);
          if (data.isReturning) {
            setReturnCustomerData(data);
            setShowWelcomeBack(true);
            setIsLookingUp(false);
            return; // Don't advance — show WelcomeBack instead
          }
        }
      } catch (e) {
        console.log("[ACTI] Customer lookup failed:", e);
        await new Promise(r => setTimeout(r, 300)); // Prevent flash
      }
      setIsLookingUp(false);
    }

    if (questionIndex < currentFlowQuestions.length - 1) {
      setQuestionIndex((i) => i + 1);
      return;
    }
    const rawNextId = getNextFlowId(currentFlowId, answersRef.current);
    if (rawNextId) {
      const nextId = findNextEnabledFlowId(rawNextId, answersRef.current);
      if (nextId) {
        setFlowHistory((h) => [...h, nextId]);
        setQuestionIndex(0);
        return;
      }
    }
    handleSubmit();
  };

  const generalGoBack = () => {
    setSlideDirection("prev");
    if (questionIndex > 0) {
      setQuestionIndex((i) => i - 1);
      return;
    }
    if (flowHistory.length > 1) {
      const prevFlowId = flowHistory[flowHistory.length - 2];
      const prevFlow = allFlows[prevFlowId];
      const prevFilteredQuestions = prevFlow
        ? prevFlow.questions.filter(q => !isQuestionDisabled(q.id))
        : [];
      setFlowHistory((h) => h.slice(0, -1));
      setQuestionIndex(prevFilteredQuestions.length > 0 ? prevFilteredQuestions.length - 1 : 0);
    }
  };

  const baseGoNext = isSpecialty ? specialtyGoNext : generalGoNext;
  const baseGoBack = isSpecialty ? specialtyGoBack : generalGoBack;

  // AI question phase navigation
  const goNext = () => {
    if (aiQuestionIndex !== null) {
      setSlideDirection("next");
      if (aiQuestionIndex < aiQuestions.length - 1) {
        setAiQuestionIndex(aiQuestionIndex + 1);
      } else {
        setAiQuestionIndex(null);
        handleSubmit();
      }
      return;
    }
    baseGoNext();
  };

  const goBack = () => {
    if (aiQuestionIndex !== null) {
      setSlideDirection("prev");
      if (aiQuestionIndex > 0) {
        setAiQuestionIndex(aiQuestionIndex - 1);
      } else {
        setAiQuestionIndex(null);
      }
      return;
    }
    baseGoBack();
  };

  const handleSubmit = async () => {
    setIsLoading(true);
    try {
      const res = await fetch("/api/consultation", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          designerId: designer.id,
          answers,
          surveyType: effectiveSurveyType,
          visitCount: returnCustomerData?.visitCount,
          isReturning: returnCustomerData?.isReturning ?? false,
          salonId: salonId || "acti",
        }),
      });
      const data = await res.json();
      setBriefing(data.briefing);
      if (data.consultationId) setConsultationId(data.consultationId);
      // 제출 성공 시 localStorage 초안 삭제
      try {
        localStorage.removeItem(draftKey);
      } catch {
        // 무시
      }
      setIsLoading(false);
      setIsComplete(true);
    } catch {
      setIsLoading(false);
      setIsComplete(true);
    }
  };

  const handleResumedDraft = () => {
    if (savedDraft) {
      setAnswers(savedDraft);
    }
    setShowDraftPrompt(false);
  };

  const handleNewStart = () => {
    try {
      localStorage.removeItem(draftKey);
    } catch {
      // 무시
    }
    setSavedDraft(null);
    setShowDraftPrompt(false);
  };

  const handleNewConsultation = () => {
    router.push(`/${designer.slug}`);
  };

  // Auto-set visitType when returning customer is detected
  useEffect(() => {
    if (returnCustomerData?.isReturning) {
      setAnswers(prev => ({ ...prev, visitType: "return" }));
    }
  }, [returnCustomerData]);

  // ── WelcomeBack handlers ──
  const handleWelcomeBackSimilar = () => {
    // Pre-fill answers from last visit and skip to later questions
    if (returnCustomerData?.previousAnswers) {
      const prefilled: Record<string, string | string[]> = {};
      const prev = returnCustomerData.previousAnswers;
      const skipKeys = new Set(["name", "phoneLast4", "고객명", "전화뒷자리", "접수시간", "상담ID", "문진ID", "디자이너"]);
      for (const [k, v] of Object.entries(prev)) {
        if (!skipKeys.has(k) && v) {
          prefilled[k] = v;
        }
      }
      const name = answersRef.current["name"];
      const phone = answersRef.current["phoneLast4"];
      const last = answersRef.current["lastName"];
      const first = answersRef.current["firstName"];
      if (name) prefilled["name"] = name;
      if (phone) prefilled["phoneLast4"] = phone;
      if (last) prefilled["lastName"] = last;
      if (first) prefilled["firstName"] = first;
      prefilled["visitType"] = "return";
      answersRef.current = prefilled;
      setAnswers(prefilled);
    }
    setPrefillMode(true);
    setShowWelcomeBack(false);
    // ★ 핵심: entry 플로우를 건너뛰고 returnWhen으로 이동
    setFlowHistory(["entry", "returnWhen"]);
    setQuestionIndex(0);
  };

  const handleWelcomeBackNew = async () => {
    setShowWelcomeBack(false);
    // ★ 핵심: visitType을 return으로 설정하고 returnWhen으로 이동
    answersRef.current = { ...answersRef.current, visitType: "return" };
    setAnswers(prev => ({ ...prev, visitType: "return" }));
    setFlowHistory(["entry", "returnWhen"]);
    setQuestionIndex(0);

    // AI 맞춤 질문 fetch (비동기, 실패해도 무시)
    if (returnCustomerData?.allHistory) {
      try {
        const res = await fetch("/api/ai/generate-questions", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            customerHistory: returnCustomerData.allHistory,
          }),
        });
        const data = await res.json();
        if (Array.isArray(data.questions) && data.questions.length > 0 && !aiQuestionsInserted) {
          setAiQuestions(data.questions);
          setAiQuestionsInserted(true);
        }
      } catch {
        // AI 질문 생성 실패 — 무시하고 일반 플로우 진행
      }
    }
  };

  const typeMeta = SURVEY_TYPE_META[effectiveSurveyType] || SURVEY_TYPE_META.general;

  // 웰컴 화면
  if (showWelcome) {
    return (
      <div className="min-h-dvh bg-white flex flex-col items-center justify-center px-5">
        <div className="w-full max-w-[480px] text-center">
          <div className="text-6xl mb-6">{typeMeta.emoji}</div>
          <h1 className="text-2xl font-bold text-[#1A1A1A] leading-snug">
            고객님을 위한 상담 준비예요 ✨
          </h1>
          <p className="mt-4 text-[15px] text-[#666] leading-relaxed">
            솔직하게 답변해주시면 더 좋은 시술이 됩니다
          </p>
          <button
            onClick={() => setShowWelcome(false)}
            className="mt-10 w-full h-[56px] text-white text-[17px] font-semibold rounded-2xl transition-opacity active:opacity-80"
            style={{ backgroundColor: typeMeta.color }}
          >
            시작하기
          </button>
          <p className="mt-3 text-[12px] text-[#999]">약 2분 소요</p>
        </div>
      </div>
    );
  }

  // 이전 초안 프롬프트
  if (showDraftPrompt) {
    return (
      <div className="min-h-dvh bg-white flex flex-col items-center justify-center px-5">
        <div className="w-full max-w-[480px]">
          <p className="text-[14px] text-[#666] mb-3">이전에 작성하던 상담이 있습니다</p>
          <h2 className="text-2xl font-bold text-[#1A1A1A] mb-8">이어서 하시겠습니까?</h2>
          <div className="flex gap-3">
            <button
              onClick={handleNewStart}
              className="flex-1 h-[52px] border-2 border-[#E5E5E5] bg-white text-[#333] text-sm font-medium rounded-xl hover:bg-[#FAFAFA] transition-colors"
            >
              처음부터
            </button>
            <button
              onClick={handleResumedDraft}
              className="flex-1 h-[52px] bg-[#A8C4E0] hover:bg-[#7BA3C9] text-white text-sm font-semibold rounded-xl transition-colors"
            >
              이어서 하기
            </button>
          </div>
        </div>
      </div>
    );
  }

  // 재방문 고객 웰컴백 화면
  if (showWelcomeBack && returnCustomerData) {
    const name = (answers["name"] as string) || "";
    const prev = returnCustomerData.previousAnswers || {};
    const buildNaturalSummary = (prevData: Record<string, string>) => {
      const parts: string[] = [];
      if (prevData["스타일설명"]) parts.push(prevData["스타일설명"].slice(0, 30));
      else if (prevData["오늘방향"]) parts.push(toKorean(prevData["오늘방향"]));
      else if (prevData["목적"]) parts.push(toKorean(prevData["목적"]));
      if (prevData["머리길이"]) parts.push(toKorean(prevData["머리길이"]));
      if (prevData["원하는느낌"]) parts.push(toKorean(prevData["원하는느낌"]) + " 느낌");
      if (parts.length === 0) return "이전 상담 기록이 있어요";
      return "지난번: " + parts.join(" · ");
    };
    const lastSummary = buildNaturalSummary(prev);

    return (
      <WelcomeBack
        name={name}
        visitCount={returnCustomerData.visitCount}
        lastVisitDate={returnCustomerData.lastVisitDate}
        lastSummary={lastSummary}
        onSimilar={handleWelcomeBackSimilar}
        onNew={handleWelcomeBackNew}
        accentColor={typeMeta.color}
      />
    );
  }

  // 고객 조회 중 로딩 화면
  if (isLookingUp) {
    return (
      <div className="min-h-dvh bg-white flex flex-col items-center justify-center px-5">
        <div className="text-center">
          <div className="w-8 h-8 border-2 border-[#A8C4E0] border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-[#666] text-sm">고객 정보 확인 중...</p>
        </div>
      </div>
    );
  }

  // 로딩 화면
  if (isLoading) {
    return (
      <div className="min-h-dvh bg-white flex flex-col items-center justify-center px-5" style={{ opacity: 1 }}>
        <div className="text-center">
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
            className="w-10 h-10 mx-auto border-2 border-acti-border border-t-acti-accent rounded-full"
          />
          <p className="mt-6 text-base font-bold text-[#1A1A1A]">브리핑 카드 생성 중</p>
          <p className="mt-2 text-[14px] text-[#666]">디자이너가 미리 준비할 수 있도록 정리하고 있어요</p>
        </div>
      </div>
    );
  }

  // 완료 화면
  if (isComplete) {
    return (
      <div className="min-h-dvh bg-white flex flex-col items-center justify-center px-5">
        <div className="w-full max-w-[480px] text-center">
          {/* SVG 애니메이션 체크마크 (바운스 포함) */}
          <div
            className="w-24 h-24 rounded-full flex items-center justify-center mx-auto mb-6"
            style={{
              backgroundColor: typeMeta.color + "22",
              animation: "scaleIn 0.4s ease-out, completeBounce 0.6s ease-out 0.4s both",
            }}
          >
            <svg
              width="48"
              height="48"
              viewBox="0 0 52 52"
              fill="none"
            >
              <circle
                cx="26"
                cy="26"
                r="22"
                stroke={typeMeta.color}
                strokeWidth="2.5"
                strokeDasharray="138"
                strokeDashoffset="138"
                strokeLinecap="round"
                style={{ animation: "checkCircle 0.5s ease-out 0.1s forwards" }}
              />
              <path
                d="M14 26 L22 34 L38 18"
                stroke={typeMeta.color}
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeDasharray="36"
                strokeDashoffset="36"
                style={{ animation: "checkMark 0.4s ease-out 0.5s forwards" }}
              />
            </svg>
          </div>

          <h1 className="text-2xl font-bold text-[#1A1A1A]">준비 완료! ✨</h1>
          <p className="mt-3 text-[15px] text-[#555] leading-relaxed">
            {designer.name} {designer.title}이 스타일을 미리 확인할게요
          </p>
          <p className="mt-1 text-[15px] text-[#666]">방문하시면 바로 시술 시작할 수 있어요</p>
          <p className="mt-3 text-[14px] text-[#888]">
            방문하시면 약 5분 더 빠르게 시술 시작할 수 있어요 ⏱️
          </p>

          {consultationId && (
            <div className="mt-6">
              <a
                href={`/${designer.slug}/review?cid=${consultationId}`}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold border-2 transition-opacity active:opacity-70"
                style={{ color: typeMeta.color, borderColor: typeMeta.color }}
              >
                <span>⭐</span>
                <span>리뷰 남기러 가기</span>
              </a>
            </div>
          )}

          <button
            onClick={() => {
              if (countdownRef.current) clearInterval(countdownRef.current);
              router.push(`/${designer.slug}`);
            }}
            className="mt-8 w-full h-[52px] text-white text-[16px] font-semibold rounded-2xl transition-opacity active:opacity-80"
            style={{ backgroundColor: typeMeta.color }}
          >
            돌아가기
          </button>

          <p className="mt-4 text-[12px] text-[#999]">
            {countdown}초 후 자동으로 돌아갑니다
          </p>
          <p className="mt-6 text-[13px] font-semibold tracking-widest text-[#CCC]">ACTI</p>
        </div>
      </div>
    );
  }

  if (!currentQuestion) return null;

  const canGoBack = isSpecialty
    ? clampedSpecialtyIndex > 0
    : (flowHistory.length > 1 || questionIndex > 0);

  return (
    <div className="min-h-dvh bg-white flex flex-col">
      {/* 상단 바 */}
      <div className="sticky top-0 z-10 bg-white">
        <div className="max-w-[480px] mx-auto px-5 py-3 flex items-center justify-between">
          {canGoBack ? (
            <button
              onClick={goBack}
              className="text-[#999] text-sm font-medium flex items-center gap-1 active:opacity-60"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <polyline points="15 18 9 12 15 6" />
              </svg>
              이전
            </button>
          ) : (
            <div className="w-12" />
          )}
          <span className="text-[12px] text-[#BBB] font-medium">
            {currentStepNumber} / {totalEstimate}
          </span>
          <div className="w-12" />
        </div>
        <ProgressBar current={answeredCount} total={totalEstimate} color={typeMeta.color} />
      </div>

      {/* 질문 카드 */}
      <div className="flex-1 flex flex-col items-center justify-center px-5 py-8">
        <div className="w-full max-w-[480px]">
          <motion.div
            key={currentQuestion.id + (aiQuestionIndex !== null ? `_ai${aiQuestionIndex}` : "")}
            initial={{ opacity: 0, x: slideDirection === "next" ? 40 : -40 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: slideDirection === "next" ? -40 : 40 }}
            transition={{ duration: 0.25 }}
          >
            <QuestionCard
              question={currentQuestion}
              value={answers[currentQuestion.id]}
              onChange={handleAnswer}
              onNext={goNext}
              pairedValue={
                currentQuestion.pairedQuestion
                  ? (answers[currentQuestion.pairedQuestion.id] as string) || ""
                  : undefined
              }
              onPairedChange={currentQuestion.pairedQuestion ? handlePairedChange : undefined}
              lastNameValue={(answers.lastName as string) || ""}
              firstNameValue={(answers.firstName as string) || ""}
              onNamePartsChange={handleNamePartsChange}
              accentColor={typeMeta.color}
            />
          </motion.div>
        </div>
      </div>

      {/* 하단 다음 버튼 */}
      <div className="sticky bottom-0 bg-white border-t border-[#F0F0F0]">
        <div className="max-w-[480px] mx-auto px-5 py-4">
          <button
            onClick={goNext}
            disabled={!answers[currentQuestion.id]}
            className="w-full h-[52px] text-white text-[16px] font-semibold rounded-2xl transition-all disabled:opacity-40"
            style={{
              backgroundColor: answers[currentQuestion.id] ? typeMeta.color : "#D1D5DB",
            }}
          >
            {questionIndex === currentFlowQuestions.length - 1 && !getNextFlowId(currentFlowId, answers)
              ? "완료"
              : "다음"}
          </button>
        </div>
      </div>
    </div>
  );
}