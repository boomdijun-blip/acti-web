import Link from "next/link";

export default function NotFound() {
  return (
    <div className="min-h-dvh flex flex-col items-center justify-center p-6 bg-white">
      <h1 className="acti-logo text-3xl mb-2">ACTI</h1>
      <p className="text-lg font-semibold text-[#1A1A1A] mb-2">페이지를 찾을 수 없어요</p>
      <p className="text-sm text-[#666] mb-8">주소를 다시 확인해주세요</p>
      <Link href="/" className="px-6 py-3 bg-[#A8C4E0] text-white rounded-xl font-semibold">
        ACTI 홈으로
      </Link>
    </div>
  );
}
