"use client";

export default function ProgressBar({
  current,
  total,
  color,
}: {
  current: number;
  total: number;
  color?: string;
}) {
  const pct = Math.min(100, Math.round((current / total) * 100));
  return (
    <div className="w-full h-1 bg-[#E0E0E0] rounded-full overflow-hidden">
      <div
        className="h-full rounded-full transition-all duration-300"
        style={{ width: `${pct}%`, backgroundColor: color || "#7BA3C9" }}
      />
    </div>
  );
}
