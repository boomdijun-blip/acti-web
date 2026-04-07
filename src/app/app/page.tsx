"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { APP_SESSION_KEY } from "./login/page";
import type { AppSessionData } from "./login/page";

export default function AppEntryPage() {
  const router = useRouter();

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
          return;
        } else {
          sessionStorage.removeItem(APP_SESSION_KEY);
        }
      }
    } catch {
      // 무시
    }
    router.replace("/app/login");
  }, [router]);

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
