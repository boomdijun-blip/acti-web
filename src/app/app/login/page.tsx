"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import type { Designer, Salon } from "@/lib/types";
import { findSalonByCode } from "@/lib/salons";

export const APP_SESSION_KEY = "acti_app_auth";

export interface AppSessionData {
  role: "designer" | "salon";
  designerSlug: string;
  timestamp: number;
}

type Stage = "code" | "role" | "designer" | "pin";

export default function AppLoginPage() {
  const router = useRouter();
  const [stage, setStage] = useState<Stage>("code");
  const [salonCode, setSalonCode] = useState("");
  const [salonCodeError, setSalonCodeError] = useState("");
  const [selectedSalon, setSelectedSalon] = useState<Salon | null>(null);
  const [role, setRole] = useState<"designer" | "salon" | null>(null);
  const [selectedDesigner, setSelectedDesigner] = useState<Designer | null>(null);
  const [pin, setPin] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [pressedKey, setPressedKey] = useState<string | null>(null);
  const pinInputRef = useRef<HTMLInputElement>(null);

  // 이미 로그인된 경우 리다이렉트
  useEffect(() => {
    try {
      const stored = sessionStorage.getItem(APP_SESSION_KEY);
      if (stored) {
        const data: AppSessionData = JSON.parse(stored);
        if (Date.now() - data.timestamp < 8 * 60 * 60 * 1000) {
          if (data.role === "salon") {
            router.replace("/app/salon");
          } else {
            router.replace("/app/designer");
          }
        } else {
          sessionStorage.removeItem(APP_SESSION_KEY);
        }
      }
    } catch {
      // 무시
    }
  }, [router]);

  useEffect(() => {
    if (stage === "pin") {
      setTimeout(() => pinInputRef.current?.focus(), 300);
    }
  }, [stage]);

  const handleSalonCodeChange = (value: string) => {
    const digits = value.replace(/\D/g, "").slice(0, 4);
    setSalonCode(digits);
    setSalonCodeError("");
  };

  const handleSalonCodeSubmit = () => {
    const salon = findSalonByCode(salonCode);
    if (salon) {
      setSelectedSalon(salon);
      setSalonCodeError("");
      setStage("role");
    } else {
      setSalonCodeError("존재하지 않는 매장 코드입니다");
    }
  };

  const handleSalonCodeKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && salonCode.length === 4) {
      handleSalonCodeSubmit();
    }
  };

  const handleSelectRole = (r: "designer" | "salon") => {
    setRole(r);
    setError("");
    if (r === "salon" && selectedSalon) {
      // 살롱 대표는 첫 번째 디자이너(원장)만 허용
      const firstDesigner = Object.values(selectedSalon.designers)[0];
      setSelectedDesigner(firstDesigner);
      setPin("");
      setStage("pin");
    } else {
      setStage("designer");
    }
  };

  const handleSelectDesigner = (slug: string) => {
    if (!selectedSalon) return;
    const d = selectedSalon.designers[slug];
    if (!d) return;
    setSelectedDesigner(d);
    setPin("");
    setError("");
    setStage("pin");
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
        `/api/admin/auth?designer=${encodeURIComponent(selectedDesigner.name)}&password=${encodeURIComponent(pin)}&salonId=${encodeURIComponent(selectedSalon?.id || "acti")}`
      );
      const data = await res.json();

      if (data.authenticated) {
        const sessionData: AppSessionData = {
          role: role ?? "designer",
          designerSlug: selectedDesigner.slug,
          timestamp: Date.now(),
        };
        sessionStorage.setItem(APP_SESSION_KEY, JSON.stringify(sessionData));

        if (role === "salon") {
          router.replace("/app/salon");
        } else {
          router.replace("/app/designer");
        }
      } else {
        setError("비밀번호가 올바르지 않습니다.");
        setPin("");
        pinInputRef.current?.focus();
      }
    } catch {
      setError("로그인 중 오류가 발생했습니다.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && pin.length === 4) {
      handleLogin();
    }
  };

  const goBack = () => {
    if (stage === "pin" && role === "designer") {
      setStage("designer");
      setPin("");
      setError("");
    } else if (stage === "pin" && role === "salon") {
      setStage("role");
      setRole(null);
      setPin("");
      setError("");
    } else if (stage === "designer") {
      setStage("role");
      setRole(null);
      setError("");
    } else if (stage === "role") {
      setStage("code");
      setSelectedSalon(null);
      setRole(null);
      setError("");
    }
  };

  const salonDisplayName = selectedSalon?.name ?? "HAIO";
  const salonSubName = selectedSalon
    ? selectedSalon.displayName.replace(selectedSalon.name, "").trim() || selectedSalon.displayName
    : "로그인";

  return (
    <div className="min-h-screen bg-acti-dark-bg">
      <AnimatePresence mode="wait">

        {/* 매장 코드 입력 */}
        {stage === "code" && (
          <motion.div
            key="code"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.3 }}
            className="min-h-screen flex flex-col items-center justify-center px-5 py-12 max-w-[480px] mx-auto"
          >
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="text-center mb-10"
            >
              <h1 className="acti-logo text-3xl text-acti-dark-text">HAIO</h1>
              <p className="mt-1 text-xs tracking-[0.3em] text-acti-dark-secondary uppercase">HAIR STUDIO</p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.15 }}
              className="w-full flex flex-col items-center"
            >
              <p className="text-xs text-acti-dark-secondary text-center mb-6 tracking-widest uppercase">매장 코드 입력</p>

              <input
                type="tel"
                inputMode="numeric"
                pattern="[0-9]*"
                value={salonCode}
                onChange={(e) => handleSalonCodeChange(e.target.value)}
                onKeyDown={handleSalonCodeKeyDown}
                maxLength={4}
                placeholder="0000"
                autoFocus
                className="w-36 text-center text-3xl font-bold tracking-[0.3em] bg-acti-dark-surface border border-acti-dark-border focus:border-acti-accent rounded-2xl px-4 py-4 outline-none text-acti-dark-text transition-colors"
              />

              {salonCodeError && (
                <p className="mt-4 text-sm text-acti-dark-secondary">{salonCodeError}</p>
              )}

              <motion.button
                whileTap={{ scale: 0.97 }}
                onClick={handleSalonCodeSubmit}
                disabled={salonCode.length !== 4}
                className={`mt-8 w-full h-12 rounded-xl text-sm font-medium transition-all flex items-center justify-center ${
                  salonCode.length === 4
                    ? "bg-acti-accent text-white"
                    : "bg-acti-dark-hover text-acti-dark-secondary cursor-not-allowed"
                }`}
              >
                확인
              </motion.button>

              <p className="mt-6 text-xs text-acti-dark-secondary text-center">
                매장 코드는 담당 관리자에게 문의해주세요
              </p>
            </motion.div>
          </motion.div>
        )}

        {/* 역할 선택 */}
        {stage === "role" && (
          <motion.div
            key="role"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.3 }}
            className="min-h-screen flex flex-col items-center justify-center px-5 py-12 max-w-[480px] mx-auto"
          >
            <button
              onClick={goBack}
              className="absolute top-6 left-6 text-sm text-acti-dark-secondary hover:text-acti-dark-text transition-colors"
            >
              이전
            </button>

            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="text-center mb-12"
            >
              <h1 className="acti-logo text-3xl text-acti-dark-text">{salonDisplayName}</h1>
              <p className="mt-1 text-xs tracking-[0.3em] text-acti-dark-secondary uppercase">{salonSubName}</p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.15 }}
              className="w-full space-y-3"
            >
              <p className="text-xs text-acti-dark-secondary text-center mb-6 tracking-widest uppercase">로그인</p>
              <button
                onClick={() => handleSelectRole("designer")}
                className="w-full h-14 rounded-2xl bg-acti-dark-surface border border-acti-dark-border text-acti-dark-text text-sm font-medium flex items-center justify-between px-5 hover:border-acti-accent transition-colors"
              >
                <span>디자이너</span>
                <svg className="w-4 h-4 text-acti-dark-secondary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 5l7 7-7 7" />
                </svg>
              </button>
              <button
                onClick={() => handleSelectRole("salon")}
                className="w-full h-14 rounded-2xl bg-acti-dark-surface border border-acti-dark-border text-acti-dark-text text-sm font-medium flex items-center justify-between px-5 hover:border-acti-accent transition-colors"
              >
                <span>살롱 대표</span>
                <svg className="w-4 h-4 text-acti-dark-secondary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 5l7 7-7 7" />
                </svg>
              </button>
            </motion.div>
          </motion.div>
        )}

        {/* 디자이너 선택 */}
        {stage === "designer" && selectedSalon && (
          <motion.div
            key="designer"
            initial={{ opacity: 0, x: 40 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -40 }}
            transition={{ duration: 0.3 }}
            className="min-h-screen flex flex-col items-center justify-center px-5 py-12 max-w-[480px] mx-auto"
          >
            <button
              onClick={goBack}
              className="absolute top-6 left-6 text-sm text-acti-dark-secondary hover:text-acti-dark-text transition-colors"
            >
              이전
            </button>

            <div className="text-center mb-10">
              <h1 className="acti-logo text-3xl text-acti-dark-text">{salonDisplayName}</h1>
              <p className="mt-1 text-xs tracking-[0.3em] text-acti-dark-secondary uppercase">{salonSubName}</p>
            </div>

            <div className="w-full bg-acti-dark-surface rounded-2xl p-6">
              {Object.values(selectedSalon.designers).map((designer, index) => (
                <motion.button
                  key={designer.slug}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.05 + index * 0.07 }}
                  onClick={() => handleSelectDesigner(designer.slug)}
                  className="w-full flex items-center justify-between py-3 border-b border-acti-dark-border last:border-0 text-left group"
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
            </div>
          </motion.div>
        )}

        {/* PIN 입력 */}
        {stage === "pin" && selectedDesigner && (
          <motion.div
            key="pin"
            initial={{ opacity: 0, x: 40 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -40 }}
            transition={{ duration: 0.3 }}
            className="min-h-screen flex flex-col items-center justify-center px-5 py-12 max-w-[480px] mx-auto"
          >
            <button
              onClick={goBack}
              className="absolute top-6 left-6 text-sm text-acti-dark-secondary hover:text-acti-dark-text transition-colors"
            >
              이전
            </button>

            <div className="text-center mb-10">
              <h1 className="acti-logo text-3xl text-acti-dark-text">{salonDisplayName}</h1>
              <p className="mt-1 text-xs tracking-[0.3em] text-acti-dark-secondary uppercase">{salonSubName}</p>
              <p className="mt-5 text-base font-medium text-acti-dark-text">{selectedDesigner.name} {selectedDesigner.title}</p>
              <p className="mt-1 text-sm text-acti-dark-secondary">4자리 비밀번호를 입력해주세요</p>
            </div>

            <div className="w-full max-w-xs">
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
                <div />
                <motion.button
                  whileTap={{ scale: 0.95 }}
                  onClick={() => handlePadPress("0")}
                  className={`w-16 h-16 mx-auto rounded-xl text-xl font-medium text-acti-dark-text transition-colors ${
                    pressedKey === "0" ? "bg-acti-dark-surface" : "bg-acti-dark-hover"
                  }`}
                >
                  0
                </motion.button>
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
            </div>
          </motion.div>
        )}

      </AnimatePresence>
    </div>
  );
}
