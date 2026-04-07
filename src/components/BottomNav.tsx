"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

interface NavItem {
  href: string;
  label: string;
  icon: string;
}

const NAV_ITEMS: NavItem[] = [
  { href: "/app/designer", label: "오늘", icon: "📋" },
  { href: "/app/designer/clients", label: "고객", icon: "👥" },
  { href: "/app/designer/reviews", label: "리뷰", icon: "⭐" },
  { href: "/app/designer/report", label: "리포트", icon: "📊" },
  { href: "/app/designer/settings", label: "설정", icon: "⚙️" },
];

export default function BottomNav() {
  const pathname = usePathname();

  const isActive = (href: string) => {
    if (href === "/app/designer") {
      return pathname === "/app/designer";
    }
    return pathname.startsWith(href);
  };

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 bg-acti-dark-bg border-t border-acti-dark-border pb-safe">
      <div className="max-w-[480px] mx-auto flex items-stretch">
        {NAV_ITEMS.map((item) => {
          const active = isActive(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex-1 flex flex-col items-center justify-center py-3 gap-1 transition-colors ${
                active ? "text-acti-accent" : "text-acti-dark-secondary"
              }`}
            >
              <span className="text-lg leading-none">{item.icon}</span>
              <span className="text-[10px] font-medium leading-none">{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
