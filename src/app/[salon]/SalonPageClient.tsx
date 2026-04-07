"use client";

import Link from "next/link";
import type { Salon } from "@/lib/salons";

export default function SalonPageClient({ salon }: { salon: Salon }) {
  const designers = Object.values(salon.designers);
  const accentColor = salon.theme.accentColor;

  return (
    <div className="min-h-dvh bg-white flex flex-col items-center justify-start px-5 pt-12 pb-10">
      <div className="w-full max-w-[480px]">
        <Link
          href="/"
          className="text-sm text-[#666] mb-8 block"
        >
          ← 뒤로
        </Link>

        {/* Logo */}
        <div className="text-center mb-8">
          <h1 className="acti-logo text-4xl text-[#1A1A1A]">{salon.name}</h1>
          <p className="mt-2 text-[15px] text-[#666]">{salon.displayName}</p>
        </div>

        {/* Label */}
        <p className="text-[14px] font-medium text-[#666] mb-4">담당 디자이너를 선택해주세요</p>

        {/* Designer cards */}
        <div className="flex flex-col gap-3">
          {designers.map((d) => (
            <Link
              key={d.slug}
              href={`/${salon.id}/${d.slug}`}
              className="group flex items-center gap-4 bg-white border-2 border-[#E5E5E5] rounded-xl p-4 transition-all duration-150"
              style={{}}
            >
              <div
                className="w-12 h-12 rounded-full flex items-center justify-center flex-shrink-0"
                style={{ backgroundColor: accentColor + "33" }}
              >
                <span className="font-bold text-lg" style={{ color: accentColor }}>{d.name[0]}</span>
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-[17px] font-semibold text-[#1A1A1A]">
                  {d.name} <span className="text-[14px] font-normal text-[#666]">{d.title}</span>
                </p>
                {d.instagram && (
                  <div className="flex items-center gap-1 mt-0.5">
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-[#999] flex-shrink-0">
                      <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
                      <circle cx="12" cy="12" r="4" />
                      <circle cx="17.5" cy="6.5" r="1.5" fill="currentColor" />
                    </svg>
                    <span className="text-[13px] text-[#999]">@{d.instagram}</span>
                  </div>
                )}
              </div>
              <span className="text-[#999] text-lg flex-shrink-0 group-hover:text-[#7BA3C9] transition-colors">→</span>
            </Link>
          ))}
        </div>

        <p className="mt-10 text-[12px] text-[#999] text-center">{salon.displayName}</p>
      </div>
    </div>
  );
}
