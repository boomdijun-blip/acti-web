import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "HAIO",
  description: "퍼스널 스타일 진단 플랫폼",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko">
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no" />
      </head>
      <body className="min-h-dvh">{children}</body>
    </html>
  );
}
