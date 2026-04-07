"use client";

import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import AdminDashboard from "@/components/AdminDashboard";
import { designers } from "@/lib/designers";
import type { Designer } from "@/lib/designers";
import { getSalon } from "@/lib/salons";

type Stage = "select" | "auth" | "dashboard";

const SESSION_KEY = "acti_admin_auth";

interface SessionData {
  designerSlug: string;
  timestamp: number;
}

export default function UnifiedAdminPage() {
  const salonInfo = getSalon("acti");
  const [stage, setStage] = useState<Stage>("select");
  const [selectedDesigner, setSelectedDesigner] = useState<Designer | null>(null);
  const [pin, setPin] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [isInitializing, setIsInitializing] = useState(true);
  const [pressedKey, setPressedKey] = useState<string | null>(null);
  const pinInputRef = useRef<HTMLInputElement>(null);

  // 세션 복원
  useEffect(() => {
    try {
      const stored = sessionStorage.getItem(SESSION_KEY);
      if (stored) {
        const data: SessionData = JSON.parse(stored);
        // 8시간 유효
        if (Date.now() - data.timestamp < 8 * 60 * 60 * 1000) {
          const designer = designers[data.designerSlug];
          if (designer) {
            setSelectedDesigner(designer);
            setStage("dashboard");
          }
        } else {
          sessionStorage.removeItem(SESSION_KEY);
        }
      }
    } catch {
      // 세션 파싱 오류 무시
    }
    setIsInitializing(false);
  }, []);

  // auth 단계 진입 시 PIN 입력창 포커스
  useEffect(() => {
    if (stage === "auth") {
      setTimeout(() => pinInputRef.current?.focus(), 300);
    }
  }, [stage]);

  const handleSelectDesigner = (slug: string) => {
    const designer = designers[slug];
    if (!designer) return;
    setSelectedDesigner(designer);
    setPin("");
    setError("");
    setStage("auth");
  };

  const handlePinChange = (value: string) => {
    const digits = value.replace(/\D/g, "").slice(0, 4);
    setPin(digits);
    setError("");
  };

  const handlePadPress = (digit: string) => {
    setPressedKey(digit);
    setTimeout(() => setPressedKey(null), 150);
    handlePinChange(pin + digit);
  };

  const handleLogin = async () => {
    if (!selectedDesigner || pin.length !== 4) return;
    setIsLoading(true);
    setError("");

    try {
      const res = await fetch(
        `/api/admin/auth?designer=${encodeURIComponent(selectedDesigner.name)}&password=${encodeURIComponent(pin)}`
      );
      const data = await res.json();

      if (data.authenticated) {
        const sessionData: SessionData = {
          designerSlug: selectedDesigner.slug,
          timestamp: Date.now(),
        };
        sessionStorage.setItem(SESSION_KEY, JSON.stringify(sessionData));
        setStage("dashboard");
      } else {
        setError("비밀번호가 올바르지 않습니다.");
        setPin("");
        pinInputRef.current?.focus();
      }
    } catch {
      setError("로그인 중 오류가 발생했습니다. 다시 시도해주세요.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && pin.length === 4) {
      handleLogin();
    }
  };

  const handleLogout = () => {
    sessionStorage.removeItem(SESSION_KEY);
    setSelectedDesigner(null);
    setPin("");
    setError("");
    setStage("select");
  };

  const handleSwitchDesigner = () => {
    sessionStorage.removeItem(SESSION_KEY);
    setPin("");
    setError("");
    setStage("select");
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

  return (
    <div className="min-h-screen bg-acti-dark-bg">
      <AnimatePresence mode="wait">

        {/* 디자이너 선택 화면 */}
        {stage === "select" && (
          <motion.div
            key="select"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.3 }}
            className="min-h-screen flex flex-col items-center justify-center px-5 py-12 max-w-[480px] mx-auto"
          >
            {/* 로고 */}
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="text-center mb-10"
            >
              <h1 className="acti-logo text-3xl text-acti-dark-text">ACTI</h1>
              <p className="mt-1 text-xs tracking-[0.3em] text-acti-dark-secondary uppercase">HAIR STUDIO</p>
            </motion.div>

            {/* 디자이너 목록 카드 */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.15 }}
              className="w-full bg-acti-dark-surface rounded-2xl p-6 mx-5"
            >
              {Object.values(designers).map((designer, index) => (
                <motion.button
                  key={designer.slug}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.2 + index * 0.08 }}
                  onClick={() => handleSelectDesigner(designer.slug)}
                  className="w-full flex items-center justify-between py-3 border-b border-acti-dark-border last:border-0 text-left transition-colors group"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-1.5 h-1.5 rounded-full bg-transparent group-hover:bg-acti-accent transition-colors" />
                    <div>
                      <p className="text-sm text-acti-dark-text font-medium">{designer.name} {designer.title}</p>
                      {designer.instagram && (
                        <p className="text-xs text-acti-dark-secondary mt-0.5">@{designer.instagram}</p>
                      )}
                    </div>
                  </div>
                  <svg className="w-4 h-4 text-acti-dark-secondary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 5l7 7-7 7" />
                  </svg>
                </motion.button>
              ))}
            </motion.div>

            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.5 }}
              className="text-xs text-acti-dark-secondary mt-12 tracking-widest uppercase"
            >
              {salonInfo?.displayName || "HAIO"}
            </motion.p>
          </motion.div>
        )}

        {/* 비밀번호 입력 화면 */}
        {stage === "auth" && selectedDesigner && (
          <motion.div
            key="auth"
            initial={{ opacity: 0, x: 40 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -40 }}
            transition={{ duration: 0.3 }}
            className="min-h-screen flex flex-col items-center justify-center px-5 py-12 max-w-[480px] mx-auto"
          >
            {/* 뒤로가기 */}
            <motion.button
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.1 }}
              onClick={() => setStage("select")}
              className="absolute top-6 left-6 text-sm text-acti-dark-secondary hover:text-acti-dark-text transition-colors"
            >
              이전
            </motion.button>

            {/* 상단 정보 */}
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="text-center mb-10"
            >
              <h1 className="acti-logo text-3xl text-acti-dark-text">ACTI</h1>
              <p className="mt-1 text-xs tracking-[0.3em] text-acti-dark-secondary uppercase">HAIR STUDIO</p>
              <p className="mt-5 text-base font-medium text-acti-dark-text">{selectedDesigner.name} {selectedDesigner.title}</p>
              <p className="mt-1 text-sm text-acti-dark-secondary">4자리 비밀번호를 입력해주세요</p>
            </motion.div>

            {/* PIN 입력 */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="w-full max-w-xs"
            >
              {/* 점 표시 */}
              <div className="flex justify-center gap-5 mb-8">
                {[0, 1, 2, 3].map((i) => (
                  <motion.div
                    key={i}
                    animate={{
                      backgroundColor: i < pin.length ? "var(--color-acti-accent)" : "var(--color-acti-dark-border)",
                    }}
                    transition={{ duration: 0.12 }}
                    className="w-3 h-3 rounded-full"
                  />
                ))}
              </div>

              {/* 숨겨진 입력 */}
              <input
                ref={pinInputRef}
                type="tel"
                inputMode="numeric"
                pattern="[0-9]*"
                value={pin}
                onChange={(e) => handlePinChange(e.target.value)}
                onKeyDown={handleKeyDown}
                maxLength={4}
                className="sr-only"
                autoComplete="off"
              />

              {/* 숫자 패드 */}
              <div className="grid grid-cols-3 gap-3 mb-6">
                {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((num) => (
                  <motion.button
                    key={num}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => handlePadPress(String(num))}
                    className={`w-16 h-16 mx-auto rounded-xl text-xl font-medium text-acti-dark-text transition-colors ${
                      pressedKey === String(num) ? "bg-acti-dark-surface" : "bg-acti-dark-hover"
                    }`}
                  >
                    {num}
                  </motion.button>
                ))}
                {/* 빈 칸 */}
                <div />
                {/* 0 */}
                <motion.button
                  whileTap={{ scale: 0.95 }}
                  onClick={() => handlePadPress("0")}
                  className={`w-16 h-16 mx-auto rounded-xl text-xl font-medium text-acti-dark-text transition-colors ${
                    pressedKey === "0" ? "bg-acti-dark-surface" : "bg-acti-dark-hover"
                  }`}
                >
                  0
                </motion.button>
                {/* 지우기 */}
                <motion.button
                  whileTap={{ scale: 0.95 }}
                  onClick={() => setPin(pin.slice(0, -1))}
                  className="w-16 h-16 mx-auto rounded-xl text-acti-dark-secondary bg-acti-dark-hover hover:bg-acti-dark-surface transition-colors flex items-center justify-center"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2M3 12l6.414 6.414a2 2 0 001.414.586H19a2 2 0 002-2V7a2 2 0 00-2-2h-8.172a2 2 0 00-1.414.586L3 12z" />
                  </svg>
                </motion.button>
              </div>

              {/* 에러 메시지 */}
              <AnimatePresence>
                {error && (
                  <motion.p
                    initial={{ opacity: 0, y: -5 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    className="text-center text-sm text-acti-dark-secondary mb-4"
                  >
                    {error}
                  </motion.p>
                )}
              </AnimatePresence>

              {/* 로그인 버튼 */}
              <motion.button
                whileTap={{ scale: 0.97 }}
                onClick={handleLogin}
                disabled={pin.length !== 4 || isLoading}
                className={`w-full h-12 rounded-xl text-sm font-medium transition-all flex items-center justify-center ${
                  pin.length === 4 && !isLoading
                    ? "bg-acti-accent text-white"
                    : "bg-acti-dark-hover text-acti-dark-secondary cursor-not-allowed"
                }`}
              >
                {isLoading ? (
                  <motion.div
                    animate={{ rotate: 360 }}
                    transition={{ duration: 0.8, repeat: Infinity, ease: "linear" }}
                    className="w-4 h-4 border-2 border-acti-dark-border border-t-acti-accent rounded-full"
                  />
                ) : (
                  "로그인"
                )}
              </motion.button>
            </motion.div>
          </motion.div>
        )}

        {/* 대시보드 화면 */}
        {stage === "dashboard" && selectedDesigner && (
          <motion.div
            key="dashboard"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
          >
            {/* 상단 액션 바 */}
            <div className="sticky top-0 z-50 bg-acti-dark-bg border-b border-acti-dark-border">
              <div className="max-w-2xl mx-auto px-4 h-12 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className="acti-logo text-lg text-acti-dark-text">ACTI</span>
                  <span className="text-sm text-acti-dark-text">
                    {selectedDesigner.name} {selectedDesigner.title}
                  </span>
                </div>
                <div className="flex items-center gap-4">
                  <button
                    onClick={handleSwitchDesigner}
                    className="text-xs text-acti-dark-secondary hover:text-acti-dark-text transition-colors"
                  >
                    다른 디자이너
                  </button>
                  <button
                    onClick={handleLogout}
                    className="text-xs text-acti-dark-text hover:text-acti-dark-secondary transition-colors"
                  >
                    로그아웃
                  </button>
                </div>
              </div>
            </div>

            <AdminDashboard designer={selectedDesigner} />
          </motion.div>
        )}

      </AnimatePresence>
    </div>
  );
}
