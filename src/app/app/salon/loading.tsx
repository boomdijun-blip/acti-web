export default function Loading() {
  return (
    <div className="min-h-dvh bg-[#0F1419] p-5">
      <div className="animate-pulse space-y-4">
        <div className="h-8 bg-[#1A2332] rounded-lg w-1/3" />
        <div className="h-24 bg-[#1A2332] rounded-xl" />
        <div className="h-24 bg-[#1A2332] rounded-xl" />
        <div className="h-24 bg-[#1A2332] rounded-xl" />
      </div>
    </div>
  );
}
