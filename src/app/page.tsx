"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { findSalonByCode } from "@/lib/salons";

export default function Home() {
  const router = useRouter();
  const [showCodeEntry, setShowCodeEntry] = useState(false);
  const [code, setCode] = useState("");
  const [error, setError] = useState("");

  const handleCodeChange = (value: string) => {
    const digits = value.replace(/\D/g, "").slice(0, 4);
    setCode(digits);
    setError("");
  };

  const handleSubmit = () => {
    const salon = findSalonByCode(code);
    if (salon) {
      router.push(`/${salon.id}`);
    } else {
      setError("존재하지 않는 매장 코드입니다");
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && code.length === 4) {
      handleSubmit();
    }
  };

  if (showCodeEntry) {
    return (
      <div className="min-h-dvh bg-white flex flex-col items-center justify-center px-5">
        <div className="w-full max-w-[480px]">
          <button
            onClick={() => { setShowCodeEntry(false); setCode(""); setError(""); }}
            className="text-sm text-[#666] mb-8 block"
          >
            ← 뒤로
          </button>

          {/* Logo */}
          <div className="text-center mb-10">
            <h1 className="acti-logo text-4xl text-[#1A1A1A]">HAIO</h1>
            <p className="mt-2 text-[15px] text-[#666]">퍼스널 스타일 진단</p>
          </div>

          {/* Code entry */}
          <div className="flex flex-col items-center">
            <p className="text-[18px] font-semibold text-[#1A1A1A] mb-8">매장 코드를 입력해주세요</p>

            <input
              type="tel"
              inputMode="numeric"
              pattern="[0-9]*"
              value={code}
              onChange={(e) => handleCodeChange(e.target.value)}
              onKeyDown={handleKeyDown}
              maxLength={4}
              placeholder="0000"
              autoFocus
              className="w-40 text-center text-4xl font-bold tracking-[0.3em] border-2 border-[#E5E5E5] focus:border-[#A8C4E0] rounded-2xl px-4 py-4 outline-none text-[#1A1A1A] transition-colors"
            />

            {error && (
              <p className="mt-4 text-[14px] text-red-500">{error}</p>
            )}

            <button
              onClick={handleSubmit}
              disabled={code.length !== 4}
              className={`mt-8 w-full h-[56px] rounded-2xl text-[17px] font-semibold transition-colors ${
                code.length === 4
                  ? "bg-[#A8C4E0] hover:bg-[#7BA3C9] text-white"
                  : "bg-[#F0F0F0] text-[#999] cursor-not-allowed"
              }`}
            >
              입장하기
            </button>

            <p className="mt-8 text-[12px] text-[#BBB] text-center">
              매장 코드는 담당 디자이너에게 문의해주세요
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-dvh bg-white flex flex-col items-center justify-center px-5" style={{ opacity: 1 }}>
      <div className="w-full max-w-[480px]">
        {/* Logo */}
        <div className="text-center mb-12">
          <h1 className="acti-logo text-4xl text-[#1A1A1A]">HAIO</h1>
          <p className="mt-2 text-[15px] text-[#666]">퍼스널 스타일 진단</p>
        </div>

        {/* Role selection */}
        <div className="flex flex-col gap-4">
          <button
            onClick={() => setShowCodeEntry(true)}
            className="w-full h-[64px] bg-[#A8C4E0] hover:bg-[#7BA3C9] text-white text-[17px] font-semibold rounded-2xl transition-colors"
          >
            고객이신가요?
          </button>
          <button
            onClick={() => router.push("/app/login")}
            className="w-full h-[64px] bg-white border-2 border-[#E5E5E5] text-[#333] text-[17px] font-semibold rounded-2xl hover:border-[#A8C4E0] hover:bg-[#E8F0F8] transition-all"
          >
            디자이너/매장 로그인
          </button>
        </div>

        <p className="mt-10 text-[12px] text-[#999] text-center">HAIO Platform</p>
      </div>
    </div>
  );
}
