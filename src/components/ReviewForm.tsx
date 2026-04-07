"use client";

import { useState, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import type { Designer } from "@/lib/designers";
import { getSalon } from "@/lib/salons";

const complaints = [
  "없었어요",
  "좌석·시설 불편",
  "대기 시간 김",
  "시술 시간 오래",
  "시술 중 불편",
  "응대 아쉬움",
  "디자이너 성향 안 맞음",
  "결과 기대와 다름",
  "가격 높음",
];

export default function ReviewForm({ designer, salonId }: { designer: Designer; salonId?: string }) {
  const searchParams = useSearchParams();
  const cid = searchParams.get("cid");
  const salonInfo = getSalon(salonId || "acti");

  const [step, setStep] = useState(0);
  const [name, setName] = useState("");
  const [phoneLast4, setPhoneLast4] = useState("");
  const [satisfaction, setSatisfaction] = useState(0);
  const [matchScore, setMatchScore] = useState(0);
  const [selectedComplaints, setSelectedComplaints] = useState<string[]>([]);
  const [complaintDetail, setComplaintDetail] = useState("");
  const [revisit, setRevisit] = useState("");
  const [feedback, setFeedback] = useState("");
  const [isComplete, setIsComplete] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [cidName, setCidName] = useState<string | null>(null);

  // cid가 있으면 문진 데이터에서 고객명 가져오기
  useEffect(() => {
    if (!cid) return;
    fetch(`/api/consultation/lookup?cid=${encodeURIComponent(cid)}&designerId=${designer.id}&salonId=${salonId || "acti"}`)
      .then(r => r.json())
      .then(data => {
        if (data.name) {
          setCidName(data.name);
          setName(data.name);
        }
      })
      .catch(() => {});
  }, [cid, designer.id]);

  const handleSubmit = async () => {
    setIsLoading(true);
    try {
      await fetch("/api/review", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          designerId: designer.id,
          name,
          phoneLast4,
          satisfaction,
          matchScore,
          complaints: selectedComplaints,
          complaintDetail,
          revisit,
          feedback,
          salonId: salonId || "acti",
          ...(cid ? { consultationId: cid } : {}),
        }),
      });
    } catch { /* ignore */ }
    setIsLoading(false);
    setIsComplete(true);
  };

  if (isComplete) {
    return (
      <div className="min-h-dvh flex flex-col items-center justify-center p-6 bg-acti-bg" style={{ opacity: 1 }}>
        <div className="text-center">
          <div className="w-16 h-16 rounded-full bg-acti-accent-light flex items-center justify-center mx-auto mb-5">
            <svg className="w-8 h-8 text-acti-accent-dark" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <h1 className="text-2xl font-semibold text-acti-text">감사합니다!</h1>
          <p className="mt-2 text-sm text-acti-secondary">소중한 의견을 남겨주셨습니다</p>
          <p className="mt-4 text-xs text-acti-caption tracking-widest uppercase">{salonInfo?.displayName || "HAIO"}</p>
        </div>
      </div>
    );
  }

  const steps = [
    // Step 0: 이름
    <div key="name" className="space-y-6" style={{ opacity: 1 }}>
      <div>
        <h2 className="text-xl font-semibold text-[#1A1A1A]">이름 또는 닉네임</h2>
        {cidName ? (
          <p className="mt-2 text-sm text-[#666666]">상담 정보에서 이름을 불러왔습니다</p>
        ) : (
          <p className="mt-2 text-sm text-[#666666]">방문 전 시술 준비에 적은 이름과 같게 적어주세요</p>
        )}
      </div>
      <input
        value={name} onChange={(e) => setName(e.target.value)}
        className="w-full bg-white border-[1.5px] border-[#E5E5E5] focus:border-[#A8C4E0] outline-none rounded-[10px] py-3.5 px-4 text-[#1A1A1A] placeholder:text-[#999] transition-colors"
        placeholder="이름"
      />
      <button onClick={() => setStep(1)} disabled={!name}
        className={`w-full h-[52px] rounded-xl text-sm font-medium transition-colors ${name ? "bg-[#A8C4E0] hover:bg-[#7BA3C9] text-white" : "bg-[#E5E5E5] text-[#999999]"}`}>
        다음
      </button>
    </div>,

    // Step 1: 전화번호 뒷자리
    <div key="phone" className="space-y-6" style={{ opacity: 1 }}>
      <div>
        <h2 className="text-xl font-semibold text-[#1A1A1A]">전화번호 뒷자리</h2>
        <p className="mt-2 text-sm text-[#666666]">예약 시 사용한 전화번호 뒷자리 4자리를 입력해주세요</p>
      </div>
      <input
        value={phoneLast4}
        onChange={(e) => {
          const val = e.target.value.replace(/\D/g, "");
          if (val.length <= 4) setPhoneLast4(val);
        }}
        inputMode="numeric"
        maxLength={4}
        className="w-full bg-white border-[1.5px] border-[#E5E5E5] focus:border-[#A8C4E0] outline-none rounded-[10px] py-3.5 px-4 text-center text-2xl tracking-widest text-[#1A1A1A] placeholder:text-[#999] transition-colors"
        placeholder="0000"
      />
      <button onClick={() => setStep(2)} disabled={phoneLast4.length !== 4}
        className={`w-full h-[52px] rounded-xl text-sm font-medium transition-colors ${phoneLast4.length === 4 ? "bg-[#A8C4E0] hover:bg-[#7BA3C9] text-white" : "bg-[#E5E5E5] text-[#999999]"}`}>
        다음
      </button>
    </div>,

    // Step 2: 만족도
    <div key="sat" className="space-y-6" style={{ opacity: 1 }}>
      <div>
        <h2 className="text-xl font-semibold text-[#1A1A1A]">오늘 방문 전체 만족도</h2>
      </div>
      <div className="flex justify-between gap-3">
        {Array.from({ length: 5 }, (_, i) => i + 1).map((n) => (
          <button key={n} onClick={() => { setSatisfaction(n); setTimeout(() => setStep(3), 300); }}
            className={`w-[60px] h-[60px] flex-1 rounded-xl text-2xl font-bold transition-all border ${
              satisfaction === n
                ? "bg-[#A8C4E0] text-white border-[#A8C4E0]"
                : "bg-white text-[#1A1A1A] border-[#E5E5E5]"
            }`}>
            {n}
          </button>
        ))}
      </div>
      <div className="flex justify-between text-xs text-[#999]">
        <span>별로예요</span><span>최고예요</span>
      </div>
    </div>,

    // Step 3: 일치도
    <div key="match" className="space-y-6" style={{ opacity: 1 }}>
      <div>
        <h2 className="text-xl font-semibold text-[#1A1A1A]">기대했던 것과 얼마나 같았나요?</h2>
        <p className="mt-2 text-sm text-[#666666]">방문 전 기대 vs 실제 결과</p>
      </div>
      <div className="flex justify-between gap-3">
        {Array.from({ length: 5 }, (_, i) => i + 1).map((n) => (
          <button key={n} onClick={() => { setMatchScore(n); setTimeout(() => setStep(4), 300); }}
            className={`w-[60px] h-[60px] flex-1 rounded-xl text-2xl font-bold transition-all border ${
              matchScore === n
                ? "bg-[#A8C4E0] text-white border-[#A8C4E0]"
                : "bg-white text-[#1A1A1A] border-[#E5E5E5]"
            }`}>
            {n}
          </button>
        ))}
      </div>
      <div className="flex justify-between text-xs text-[#999]">
        <span>완전 달랐어요</span><span>기대 그대로</span>
      </div>
    </div>,

    // Step 4: 불편사항
    <div key="complaints" className="space-y-4" style={{ opacity: 1 }}>
      <div>
        <h2 className="text-xl font-semibold text-[#1A1A1A]">불편한 점이 있었다면?</h2>
        <p className="mt-2 text-sm text-[#666666]">복수 선택 가능</p>
      </div>
      <div className="flex flex-wrap gap-2">
        {complaints.map((c) => {
          const sel = selectedComplaints.includes(c);
          return (
            <button key={c} onClick={() => {
              setSelectedComplaints((prev) => sel ? prev.filter((x) => x !== c) : [...prev, c]);
            }}
              className={`px-4 py-2 rounded-lg text-sm border transition-colors ${
                sel
                  ? "bg-[#A8C4E0] border-[#A8C4E0] text-white font-medium"
                  : "bg-white border-[#E5E5E5] text-[#333]"
              }`}>
              {c}
            </button>
          );
        })}
      </div>
      <button onClick={() => setStep(5)} disabled={selectedComplaints.length === 0}
        className={`w-full h-[52px] rounded-xl text-sm font-medium transition-colors ${selectedComplaints.length > 0 ? "bg-[#A8C4E0] hover:bg-[#7BA3C9] text-white" : "bg-[#E5E5E5] text-[#999999]"}`}>
        다음
      </button>
    </div>,

    // Step 5: 재방문
    <div key="revisit" className="space-y-4" style={{ opacity: 1 }}>
      <h2 className="text-xl font-semibold text-[#1A1A1A]">다음에 또 오실 건가요?</h2>
      <div className="flex flex-wrap gap-2">
        {["꼭 올게요!", "아마도요", "잘 모르겠어요"].map((opt) => (
          <button key={opt} onClick={() => { setRevisit(opt); setTimeout(() => setStep(6), 300); }}
            className={`px-4 py-2 rounded-lg text-sm border transition-colors ${
              revisit === opt
                ? "bg-[#A8C4E0] border-[#A8C4E0] text-white font-medium"
                : "bg-white border-[#E5E5E5] text-[#333]"
            }`}>
            {opt}
          </button>
        ))}
      </div>
    </div>,

    // Step 6: 자유의견 + 제출
    <div key="feedback" className="space-y-6" style={{ opacity: 1 }}>
      <div>
        <h2 className="text-xl font-semibold text-[#1A1A1A]">{designer.name} {designer.title}님에게 한마디</h2>
        <p className="mt-2 text-sm text-[#666666]">칭찬이든 아쉬운 점이든 자유롭게 (선택)</p>
      </div>
      <textarea value={feedback} onChange={(e) => setFeedback(e.target.value)}
        className="w-full bg-white border border-[#E5E5E5] focus:border-[#A8C4E0] outline-none rounded-[10px] py-3.5 px-4 text-[#1A1A1A] placeholder:text-[#999] resize-none transition-colors"
        placeholder="자유롭게 적어주세요..." rows={4} />
      <button onClick={handleSubmit} disabled={isLoading}
        className="w-full h-[52px] bg-[#A8C4E0] hover:bg-[#7BA3C9] text-white rounded-xl text-sm font-medium transition-colors">
        {isLoading ? "제출 중..." : "제출하기"}
      </button>
    </div>,
  ];

  return (
    <div className="min-h-dvh flex flex-col bg-acti-bg">
      {/* 헤더 */}
      <div className="sticky top-0 z-10 bg-acti-bg border-b border-acti-border">
        <div className="max-w-[480px] mx-auto px-5 py-4">
          <div className="flex items-center justify-between mb-3">
            <button onClick={() => step > 0 && setStep(step - 1)}
              className={`text-sm text-acti-secondary ${step === 0 ? "invisible" : ""}`}>
              ← 뒤로
            </button>
            <span className="text-sm font-semibold text-[#1A1A1A]">{designer.name} {designer.title}</span>
            <span className="text-sm font-semibold text-[#333]">{step + 1} / 7</span>
          </div>
          {/* 진행 바 — 리뷰는 골드 컬러 */}
          <div className="relative h-[4px] bg-acti-border rounded-full overflow-hidden">
            <div
              className="absolute top-0 left-0 h-full rounded-full transition-all duration-300"
              style={{ width: `${((step + 1) / 7) * 100}%`, backgroundColor: "#FBBF24" }}
            />
          </div>
        </div>
      </div>

      <div className="flex-1 max-w-[480px] mx-auto w-full px-5 pt-8 pb-12">
        {steps[step]}
      </div>
    </div>
  );
}
