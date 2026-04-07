"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { findSalonForDesigner, getSalon } from "@/lib/salons";
import { APP_SESSION_KEY } from "../login/page";
import type { AppSessionData } from "../login/page";

// ── 타입 정의 ──
interface ConsultationItem {
  id: string;
  userName: string;
  phoneLast4: string;
  status: string;
  createdAt: string;
  answers: Record<string, string>;
  hasTreatment: boolean;
  hasReview: boolean;
}

interface TreatmentItem { [key: string]: string; }
interface ReviewItem { [key: string]: string; }

interface DesignerData {
  consultations: ConsultationItem[];
  treatments: TreatmentItem[];
  reviews: ReviewItem[];
}

interface DesignerStats {
  id: string;
  name: string;
  title: string;
  totalCustomers: number;
  newCustomers: number;
  returnCustomers: number;
  totalRevenue: number;
  avgPerCustomer: number | null;
  avgSatisfaction: number | null;
  revisitRate: number | null;
  prevMonthCustomers: number;
  prevMonthRevenue: number;
  todayCount: number;
  completionRate: number | null;
  surveyTypeEmojis: string;
}

const DESIGNERS = [
  { id: "junseo", name: "준서", title: "원장" },
  { id: "dohee", name: "도희", title: "실장" },
  { id: "minjae", name: "민재", title: "디자이너" },
  { id: "woosung", name: "우성", title: "디자이너" },
];

// ── 날짜 파싱 ──
function parseKoreanDate(d: string): Date | null {
  if (!d) return null;
  const str = d.replace(/\.\s*/g, ".").trim();
  const ampmMatch = str.match(/(\d{4})\.(\d{1,2})\.(\d{1,2})\.?\s*(AM|PM|오전|오후)\s*(\d{1,2}):(\d{1,2})(?::\d{1,2})?/i);
  if (ampmMatch) {
    const [, y, mo, day, ampm, hStr, minStr] = ampmMatch;
    let h = parseInt(hStr, 10);
    const ampmUpper = ampm.toUpperCase();
    if ((ampmUpper === "AM" || ampm === "오전") && h === 12) h = 0;
    if ((ampmUpper === "PM" || ampm === "오후") && h !== 12) h += 12;
    return new Date(parseInt(y), parseInt(mo) - 1, parseInt(day), h, parseInt(minStr));
  }
  const numMatch = str.match(/(\d{4})\.(\d{1,2})\.(\d{1,2})\.?\s*(\d{1,2}):(\d{1,2})/);
  if (numMatch) {
    const [, y, mo, day, h, minStr] = numMatch;
    return new Date(parseInt(y), parseInt(mo) - 1, parseInt(day), parseInt(h), parseInt(minStr));
  }
  return null;
}

function calcStats(data: DesignerData, designerId: string, designerName: string, designerTitle: string, year: number, month: number): DesignerStats {
  const prevYear = month === 1 ? year - 1 : year;
  const prevMonth = month === 1 ? 12 : month - 1;

  const monthConsultations = data.consultations.filter(c => {
    const d = parseKoreanDate(c.createdAt);
    return d && d.getFullYear() === year && d.getMonth() + 1 === month;
  });
  const prevMonthConsultations = data.consultations.filter(c => {
    const d = parseKoreanDate(c.createdAt);
    return d && d.getFullYear() === prevYear && d.getMonth() + 1 === prevMonth;
  });

  const monthTreatments = data.treatments.filter(tr => {
    const d = parseKoreanDate(tr["기록시간"]);
    return d && d.getFullYear() === year && d.getMonth() + 1 === month;
  });
  const prevMonthTreatments = data.treatments.filter(tr => {
    const d = parseKoreanDate(tr["기록시간"]);
    return d && d.getFullYear() === prevYear && d.getMonth() + 1 === prevMonth;
  });

  const monthReviews = data.reviews.filter(r => {
    const d = parseKoreanDate(r["작성시간"]);
    return d && d.getFullYear() === year && d.getMonth() + 1 === month;
  });

  const totalCustomers = monthConsultations.length;
  const newCustomers = monthConsultations.filter(c => c.answers["방문유형"] === "신규" || c.answers["방문유형"] === "new").length;
  const returnCustomers = totalCustomers - newCustomers;

  const totalRevenue = monthTreatments.reduce((sum, tr) => {
    const raw = (tr["결제금액"] || "").replace(/[,원\s]/g, "");
    const n = parseInt(raw, 10);
    return sum + (isNaN(n) ? 0 : n);
  }, 0);
  const prevMonthRevenue = prevMonthTreatments.reduce((sum, tr) => {
    const raw = (tr["결제금액"] || "").replace(/[,원\s]/g, "");
    const n = parseInt(raw, 10);
    return sum + (isNaN(n) ? 0 : n);
  }, 0);

  const avgPerCustomer = totalRevenue > 0 && totalCustomers > 0
    ? Math.round(totalRevenue / totalCustomers)
    : null;

  const avgSatisfaction = monthReviews.length > 0
    ? monthReviews.reduce((sum, r) => sum + (Number(r["전체만족도"]) || 0), 0) / monthReviews.length
    : null;

  const revisitYes = monthReviews.filter(r => r["재방문의향"] === "꼭 올게요!").length;
  const revisitRate = monthReviews.length > 0
    ? Math.round((revisitYes / monthReviews.length) * 100)
    : null;

  // 오늘 고객 수
  const now = new Date();
  const todayStr = `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,"0")}-${String(now.getDate()).padStart(2,"0")}`;
  function extractDate(d: string) {
    if (!d) return "";
    const m = d.match(/(\d{4})\.\s*(\d{1,2})\.\s*(\d{1,2})/);
    if (m) return `${m[1]}-${m[2].padStart(2,"0")}-${m[3].padStart(2,"0")}`;
    return "";
  }
  const todayCount = data.consultations.filter(c => extractDate(c.createdAt) === todayStr).length;

  // 상담 완료율 (시술 기록 있는 비율)
  const completionRate = totalCustomers > 0
    ? Math.round((monthConsultations.filter(c => c.hasTreatment).length / totalCustomers) * 100)
    : null;

  // 시술 타입 분포 (이모지)
  const typeEmojiMap: Record<string, string> = { perm: "🌀", color: "🎨", mens: "👨", womens: "👩", general: "✨" };
  const typeCountMap: Record<string, number> = {};
  monthConsultations.forEach(c => {
    const raw = c.answers["설문타입"] || c.answers["surveyType"] || "general";
    typeCountMap[raw] = (typeCountMap[raw] || 0) + 1;
  });
  const surveyTypeEmojis = Object.entries(typeCountMap)
    .sort((a, b) => b[1] - a[1])
    .map(([type, cnt]) => `${typeEmojiMap[type] || "✨"}×${cnt}`)
    .join(" ");

  return {
    id: designerId,
    name: designerName,
    title: designerTitle,
    totalCustomers,
    newCustomers,
    returnCustomers,
    totalRevenue,
    avgPerCustomer,
    avgSatisfaction: avgSatisfaction !== null ? Math.round(avgSatisfaction * 10) / 10 : null,
    revisitRate,
    prevMonthCustomers: prevMonthConsultations.length,
    prevMonthRevenue,
    todayCount,
    completionRate,
    surveyTypeEmojis,
  };
}

function formatRevenue(amount: number): string {
  if (amount <= 0) return "—";
  if (amount < 100000) return `${amount.toLocaleString()}`;
  if (amount < 1000000) return `${(amount / 10000).toFixed(1)}만`;
  return `${Math.round(amount / 10000)}만`;
}

function GrowthBadge({ current, prev }: { current: number; prev: number }) {
  if (prev === 0) return null;
  const diff = current - prev;
  const pct = Math.round((diff / prev) * 100);
  if (diff === 0) return <span className="text-[10px] text-acti-dark-secondary">±0%</span>;
  return (
    <span className="text-[10px] text-acti-dark-secondary">
      {diff > 0 ? "▲" : "▼"}{Math.abs(pct)}%
    </span>
  );
}

export default function AppSalonPage() {
  const router = useRouter();
  const [isInitializing, setIsInitializing] = useState(true);
  const [salonId, setSalonId] = useState<string>("acti");

  const [designerData, setDesignerData] = useState<Record<string, DesignerData>>({});
  const [dataLoading, setDataLoading] = useState(false);
  const [reportMonth, setReportMonth] = useState(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  });

  useEffect(() => {
    try {
      const stored = sessionStorage.getItem(APP_SESSION_KEY);
      if (stored) {
        const data: AppSessionData = JSON.parse(stored);
        if (Date.now() - data.timestamp < 8 * 60 * 60 * 1000) {
          if (data.role !== "salon") {
            router.replace("/app/designer");
            return;
          }
          setSalonId(findSalonForDesigner(data.designerSlug) || "acti");
          setIsInitializing(false);
          return;
        }
      }
    } catch {
      // 무시
    }
    router.replace("/app/login");
  }, [router]);

  useEffect(() => {
    if (isInitializing) return;
    const load = async () => {
      setDataLoading(true);
      try {
        const results = await Promise.all(
          DESIGNERS.map(d =>
            fetch(`/api/admin?designerId=${d.id}`, { cache: "no-store" }).then(r => r.json())
          )
        );
        const map: Record<string, DesignerData> = {};
        DESIGNERS.forEach((d, i) => {
          map[d.id] = {
            consultations: results[i].consultations || [],
            treatments: results[i].treatments || [],
            reviews: results[i].reviews || [],
          };
        });
        setDesignerData(map);
      } catch {
        // 무시
      }
      setDataLoading(false);
    };
    load();
  }, [isInitializing]);

  const handleLogout = () => {
    sessionStorage.removeItem(APP_SESSION_KEY);
    router.replace("/app/login");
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

  const [year, month] = reportMonth.split("-").map(Number);

  const stats: DesignerStats[] = DESIGNERS.map(d => {
    const data = designerData[d.id] || { consultations: [], treatments: [], reviews: [] };
    return calcStats(data, d.id, d.name, d.title, year, month);
  });

  const salonTotalCustomers = stats.reduce((s, d) => s + d.totalCustomers, 0);
  const salonTotalRevenue = stats.reduce((s, d) => s + d.totalRevenue, 0);
  const satisfactionValues = stats.filter(d => d.totalCustomers > 0 && d.avgSatisfaction !== null).map(d => d.avgSatisfaction as number);
  const salonAvgSatisfaction = satisfactionValues.length > 0
    ? (satisfactionValues.reduce((a, b) => a + b, 0) / satisfactionValues.length).toFixed(1)
    : null;

  const koreanMonthLabel = `${year}년 ${month}월`;
  const monthOptions = Array.from({ length: 12 }, (_, i) => {
    const m = i + 1;
    return { value: `${year}-${String(m).padStart(2, "0")}`, label: `${m}월` };
  });

  return (
    <div className="min-h-screen bg-acti-dark-bg">

      {/* 헤더 */}
      <div className="border-b border-acti-dark-border sticky top-0 z-20 bg-acti-dark-bg">
        <div className="max-w-2xl mx-auto px-5 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="acti-logo text-2xl text-acti-dark-text">{getSalon(salonId)?.name || "HAIO"}</span>
            <span className="text-sm text-acti-dark-secondary">살롱 전체 현황</span>
          </div>
          <button
            onClick={handleLogout}
            className="text-xs text-acti-dark-secondary hover:text-acti-dark-text transition-colors"
          >
            로그아웃
          </button>
        </div>
      </div>

      <div className="max-w-2xl mx-auto px-5 py-6 space-y-6">

        {/* 월 선택 */}
        <div>
          <p className="text-xs text-acti-dark-secondary mb-3">조회 월</p>
          <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1 mb-3">
            {monthOptions.map(opt => (
              <button
                key={opt.value}
                onClick={() => setReportMonth(opt.value)}
                className={`flex-shrink-0 px-3 py-1.5 text-xs rounded-lg transition-colors ${
                  reportMonth === opt.value
                    ? "bg-acti-accent text-white"
                    : "border border-acti-dark-border text-acti-dark-secondary hover:border-acti-accent hover:text-acti-dark-text"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs text-acti-dark-secondary">연도:</span>
            <button
              onClick={() => setReportMonth(`${year - 1}-${String(month).padStart(2, "0")}`)}
              className="px-3 py-1 text-xs border border-acti-dark-border text-acti-dark-secondary rounded-lg hover:border-acti-accent hover:text-acti-dark-text transition-colors"
            >
              {year - 1}년
            </button>
            <button
              onClick={() => setReportMonth(`${year + 1}-${String(month).padStart(2, "0")}`)}
              className="px-3 py-1 text-xs border border-acti-dark-border text-acti-dark-secondary rounded-lg hover:border-acti-accent hover:text-acti-dark-text transition-colors"
            >
              {year + 1}년
            </button>
          </div>
        </div>

        {/* 살롱 전체 요약 */}
        <div className="bg-acti-dark-surface rounded-2xl p-6" style={{ background: "linear-gradient(135deg, #1C1F26 0%, #1e2230 100%)" }}>
          <p className="text-xs text-acti-dark-secondary mb-4">살롱 전체 — {koreanMonthLabel}</p>
          {dataLoading ? (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-4">
                {[0, 1].map(i => (
                  <div key={i} className="space-y-2">
                    <div className="h-3 w-16 bg-acti-dark-hover animate-pulse rounded-lg" />
                    <div className="h-8 w-24 bg-acti-dark-hover animate-pulse rounded-lg" />
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-6 mb-4">
                <div>
                  <p className="text-xs text-acti-dark-secondary mb-1">전체 고객</p>
                  <p className="text-2xl font-bold text-acti-accent leading-none">
                    {salonTotalCustomers}
                    <span className="text-xs text-acti-dark-secondary font-normal ml-1">명</span>
                  </p>
                </div>
                <div>
                  <p className="text-xs text-acti-dark-secondary mb-1">총 매출</p>
                  <p className="text-2xl font-bold text-acti-accent leading-none">
                    {salonTotalRevenue > 0
                      ? <>{Math.round(salonTotalRevenue / 10000)}<span className="text-xs text-acti-dark-secondary font-normal ml-1">만원</span></>
                      : <span className="text-acti-dark-secondary text-xl">—</span>
                    }
                  </p>
                </div>
              </div>
              <p className="text-sm text-acti-dark-secondary">
                평균 만족도&nbsp;
                <span className="font-semibold text-acti-dark-text">
                  {salonAvgSatisfaction ?? "—"}
                  {salonAvgSatisfaction && "/5"}
                </span>
              </p>
            </>
          )}
        </div>

        {/* 디자이너별 카드 */}
        <div>
          <p className="text-xs text-acti-dark-secondary mb-3">디자이너별</p>
          <div className="space-y-3">
            {dataLoading
              ? DESIGNERS.map((_, i) => (
                  <div key={i} className="bg-acti-dark-surface rounded-xl p-4 space-y-3">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-full bg-acti-dark-hover animate-pulse" />
                      <div className="h-4 w-16 bg-acti-dark-hover animate-pulse rounded-lg" />
                    </div>
                    <div className="grid grid-cols-4 gap-2">
                      {[0, 1, 2, 3].map(j => (
                        <div key={j} className="space-y-1">
                          <div className="h-3 w-8 bg-acti-dark-hover animate-pulse rounded-lg" />
                          <div className="h-5 w-12 bg-acti-dark-hover animate-pulse rounded-lg" />
                        </div>
                      ))}
                    </div>
                  </div>
                ))
              : stats.map((d, i) => (
                  <motion.div
                    key={d.id}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.05 }}
                    className="bg-acti-dark-surface rounded-xl p-4"
                  >
                    <div className="flex items-center justify-between gap-3 mb-3">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full bg-acti-accent/20 flex items-center justify-center">
                          <span className="text-sm font-semibold text-acti-accent">{d.name[0]}</span>
                        </div>
                        <div>
                          <span className="font-semibold text-acti-dark-text text-sm">{d.name}</span>
                          <span className="text-xs text-acti-dark-secondary ml-1.5">{d.title}</span>
                        </div>
                      </div>
                      {d.todayCount > 0 && (
                        <span className="text-xs bg-acti-accent/20 text-acti-accent rounded-full px-2 py-0.5 font-medium">
                          오늘 {d.todayCount}명
                        </span>
                      )}
                    </div>

                    {/* 시술 타입 이모지 분포 */}
                    {d.surveyTypeEmojis && (
                      <p className="text-xs text-acti-dark-secondary mb-3">{d.surveyTypeEmojis}</p>
                    )}

                    <div className="grid grid-cols-4 gap-2 mb-3">
                      <div>
                        <p className="text-xs text-acti-dark-secondary mb-1">고객</p>
                        {d.totalCustomers === 0 ? (
                          <span className="text-lg font-bold text-acti-dark-secondary">—</span>
                        ) : (
                          <div className="flex items-baseline gap-1">
                            <span className="text-lg font-bold text-acti-dark-text">{d.totalCustomers}</span>
                            <GrowthBadge current={d.totalCustomers} prev={d.prevMonthCustomers} />
                          </div>
                        )}
                        {d.totalCustomers > 0 && (
                          <p className="text-[10px] text-acti-dark-secondary mt-0.5">신{d.newCustomers}/재{d.returnCustomers}</p>
                        )}
                      </div>
                      <div>
                        <p className="text-xs text-acti-dark-secondary mb-1">매출</p>
                        {d.totalCustomers === 0 ? (
                          <span className="text-lg font-bold text-acti-dark-secondary">—</span>
                        ) : (
                          <div className="flex items-baseline gap-1">
                            <span className="text-lg font-bold text-acti-dark-text">{formatRevenue(d.totalRevenue)}</span>
                            <GrowthBadge current={d.totalRevenue} prev={d.prevMonthRevenue} />
                          </div>
                        )}
                      </div>
                      <div>
                        <p className="text-xs text-acti-dark-secondary mb-1">만족</p>
                        {d.totalCustomers === 0 || d.avgSatisfaction === null ? (
                          <span className="text-lg font-bold text-acti-dark-secondary">—</span>
                        ) : (
                          <span className="text-lg font-bold text-acti-dark-text">{d.avgSatisfaction}</span>
                        )}
                      </div>
                      <div>
                        <p className="text-xs text-acti-dark-secondary mb-1">재방문</p>
                        {d.totalCustomers === 0 || d.revisitRate === null ? (
                          <span className="text-lg font-bold text-acti-dark-secondary">—</span>
                        ) : (
                          <span className="text-lg font-bold text-acti-dark-text">{d.revisitRate}%</span>
                        )}
                      </div>
                    </div>

                    {/* 상담 완료율 프로그레스 바 */}
                    {d.completionRate !== null && d.totalCustomers > 0 && (
                      <div>
                        <div className="flex justify-between text-[10px] text-acti-dark-secondary mb-1">
                          <span>상담 완료율</span>
                          <span>{d.completionRate}%</span>
                        </div>
                        <div className="h-1.5 bg-acti-dark-border rounded-full overflow-hidden">
                          <div
                            className="h-full bg-acti-accent rounded-full transition-all"
                            style={{ width: `${d.completionRate}%` }}
                          />
                        </div>
                      </div>
                    )}
                  </motion.div>
                ))
            }
          </div>
        </div>

        {/* 비교 테이블 */}
        {!dataLoading && (
          <div>
            <p className="text-xs text-acti-dark-secondary mb-3">비교표</p>
            <div className="bg-acti-dark-surface rounded-xl overflow-hidden">
              <table className="w-full">
                <thead>
                  <tr className="bg-acti-dark-hover">
                    <th className="text-left px-4 py-3 text-xs text-acti-dark-secondary font-normal">디자이너</th>
                    <th className="text-right px-4 py-3 text-xs text-acti-dark-secondary font-normal">고객</th>
                    <th className="text-right px-4 py-3 text-xs text-acti-dark-secondary font-normal">매출</th>
                    <th className="text-right px-4 py-3 text-xs text-acti-dark-secondary font-normal">객단가</th>
                    <th className="text-right px-4 py-3 text-xs text-acti-dark-secondary font-normal">만족도</th>
                    <th className="text-right px-4 py-3 text-xs text-acti-dark-secondary font-normal">재방문</th>
                  </tr>
                </thead>
                <tbody>
                  {stats.map((d, i) => (
                    <tr key={d.id} className={i < stats.length - 1 ? "border-b border-acti-dark-border" : ""}>
                      <td className="px-4 py-3 text-sm text-acti-dark-text">{d.name}</td>
                      <td className="px-4 py-3 text-right text-sm text-acti-dark-text">{d.totalCustomers}명</td>
                      <td className="px-4 py-3 text-right text-sm text-acti-dark-text">
                        {d.totalRevenue > 0 ? `${formatRevenue(d.totalRevenue)}원` : "—"}
                      </td>
                      <td className="px-4 py-3 text-right text-sm text-acti-dark-secondary">
                        {d.avgPerCustomer ? `${Math.round(d.avgPerCustomer / 1000)}k` : "—"}
                      </td>
                      <td className="px-4 py-3 text-right text-sm text-acti-dark-text">
                        {d.totalCustomers > 0 && d.avgSatisfaction !== null ? d.avgSatisfaction : "—"}
                      </td>
                      <td className="px-4 py-3 text-right text-sm text-acti-dark-text">
                        {d.totalCustomers > 0 && d.revisitRate !== null ? `${d.revisitRate}%` : "—"}
                      </td>
                    </tr>
                  ))}
                  <tr className="border-t border-acti-dark-border bg-acti-dark-hover">
                    <td className="px-4 py-3 text-xs text-acti-dark-secondary uppercase tracking-wide">합계</td>
                    <td className="px-4 py-3 text-right text-sm text-acti-dark-text">{salonTotalCustomers}명</td>
                    <td className="px-4 py-3 text-right text-sm text-acti-dark-text">
                      {salonTotalRevenue > 0 ? `${formatRevenue(salonTotalRevenue)}원` : "—"}
                    </td>
                    <td className="px-4 py-3 text-right text-sm text-acti-dark-secondary">
                      {salonTotalRevenue > 0 && salonTotalCustomers > 0
                        ? `${Math.round(salonTotalRevenue / salonTotalCustomers / 1000)}k`
                        : "—"}
                    </td>
                    <td className="px-4 py-3 text-right text-sm text-acti-dark-text">
                      {salonAvgSatisfaction ?? "—"}
                    </td>
                    <td className="px-4 py-3 text-right text-sm text-acti-dark-secondary">—</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        )}

        <p className="text-xs text-acti-dark-secondary text-center pb-4 tracking-widest uppercase">
          {getSalon(salonId)?.name || "HAIO"} Hair Studio
        </p>
      </div>
    </div>
  );
}
