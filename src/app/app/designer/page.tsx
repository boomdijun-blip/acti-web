"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import AdminDashboard from "@/components/AdminDashboard";
import BottomNav from "@/components/BottomNav";
import { designers } from "@/lib/designers";
import type { Designer } from "@/lib/designers";
import { findSalonForDesigner, getSalon } from "@/lib/salons";
import { APP_SESSION_KEY } from "../login/page";
import type { AppSessionData } from "../login/page";

export default function AppDesignerPage() {
  const router = useRouter();
  const [designer, setDesigner] = useState<Designer | null>(null);
  const [salonId, setSalonId] = useState<string>("acti");
  const [isInitializing, setIsInitializing] = useState(true);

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

  return (
    <div className="min-h-screen bg-acti-dark-bg pb-16">
      {/* 상단 헤더 */}
      <div className="sticky top-0 z-40 bg-acti-dark-bg border-b border-acti-dark-border">
        <div className="max-w-2xl mx-auto px-4 h-12 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="acti-logo text-lg text-acti-dark-text">{getSalon(salonId)?.name || "HAIO"}</span>
            <span className="text-sm text-acti-dark-text">
              {designer.name} {designer.title}
            </span>
          </div>
        </div>
      </div>

      <AdminDashboard designer={designer} salonId={salonId} />
      <BottomNav />
    </div>
  );
}
