#!/usr/bin/env node
// HAIO 1차 시스템 데이터 export 스크립트
// Google Sheets webhook을 통해 모든 디자이너의 상담·시술·리뷰 데이터를 받아서
// 단일 JSON 파일로 저장한다. 노트북의 2차 HAIO 시스템 import용.
//
// 사용:
//   node scripts/export-haio-data.mjs
//   (DATABASE_URL/SHEETS_WEBHOOK_URL_ACTI 는 .env에서 읽음)
//
// 출력: ./export/haio-export-YYYY-MM-DD.json

import fs from "node:fs";
import path from "node:path";

const SHEETS_WEBHOOK_URL =
  process.env.SHEETS_WEBHOOK_URL_ACTI ||
  process.env.SHEETS_WEBHOOK_URL ||
  // 폴백: .env 파일에 있는 값 직접 읽기
  readEnvFile()?.SHEETS_WEBHOOK_URL_ACTI ||
  readEnvFile()?.SHEETS_WEBHOOK_URL;

const DESIGNERS = [
  { slug: "junseo",  name: "준서", title: "원장" },
  { slug: "dohee",   name: "도희", title: "실장" },
  { slug: "minjae",  name: "민재", title: "디자이너" },
  { slug: "woosung", name: "우성", title: "디자이너" },
];

const SUSPICIOUS_KEYWORDS = ["테스트", "test", "ai", "검증", "닉네임", "샘플", "더미", "demo"];
const HANGUL_ONLY = /^[가-힣\s]+$/;

function readEnvFile() {
  const envPath = path.resolve(".env");
  if (!fs.existsSync(envPath)) return null;
  const out = {};
  for (const line of fs.readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*"?([^"]*?)"?\s*$/);
    if (m) out[m[1]] = m[2];
  }
  return out;
}

async function fetchAction(action, designerName = "") {
  if (!SHEETS_WEBHOOK_URL) throw new Error("SHEETS_WEBHOOK_URL 미설정");
  const url =
    `${SHEETS_WEBHOOK_URL}?action=${action}` +
    (designerName ? `&designer=${encodeURIComponent(designerName)}` : "");
  const res = await fetch(url, { redirect: "follow" });
  const text = await res.text();
  try {
    return JSON.parse(text);
  } catch {
    // Apps Script가 가끔 googleusercontent 리다이렉트로 응답
    const match = text.match(/https:\/\/script\.googleusercontent\.com[^"']*/);
    if (match) {
      const r = await fetch(match[0]);
      return await r.json();
    }
    throw new Error(`JSON 파싱 실패: ${text.slice(0, 200)}`);
  }
}

function classifyName(rawName) {
  const name = String(rawName ?? "").trim().replace(/\s+/g, " ");
  const flags = {
    isEmpty: name.length === 0,
    isShort: name.length > 0 && name.length < 2,
    isSuspect: false,
    hasNonHangul: name.length > 0 && !HANGUL_ONLY.test(name),
  };
  const lower = name.toLowerCase();
  if (SUSPICIOUS_KEYWORDS.some((k) => lower.includes(k))) flags.isSuspect = true;
  flags.isAnomaly = flags.isEmpty || flags.isShort || flags.isSuspect || flags.hasNonHangul;
  // 본명 추정 분리 (한국 성 1글자 기준 — 2자 성은 드물어서 추후 수동 보정 가능)
  let guessedLastName = null;
  let guessedFirstName = null;
  if (!flags.isEmpty && !flags.isSuspect && !flags.hasNonHangul && name.length >= 2) {
    guessedLastName = name[0];
    guessedFirstName = name.slice(1);
  }
  return { cleanedName: name, guessedLastName, guessedFirstName, flags };
}

async function main() {
  if (!SHEETS_WEBHOOK_URL) {
    console.error("❌ SHEETS_WEBHOOK_URL 환경변수가 비어있습니다.");
    process.exit(1);
  }

  console.log("▶ HAIO 1차 시스템 데이터 export 시작");
  console.log("  webhook:", SHEETS_WEBHOOK_URL.slice(0, 50) + "...");
  console.log();

  // 시트 상태
  const status = await fetchAction("status");
  console.log("📊 시트 현황:");
  for (const s of status.sheets || []) {
    console.log(`   - ${s.name}: ${s.rows}행`);
  }
  console.log();

  // 디자이너별 데이터 수집
  const allConsultations = [];
  const allTreatments = [];
  const allReviews = [];

  for (const d of DESIGNERS) {
    console.log(`▶ ${d.name} ${d.title} 데이터 수집 중...`);

    // consultations
    try {
      const r = await fetchAction("consultations", d.name);
      const arr = r.consultations || [];
      console.log(`   상담: ${arr.length}건`);
      for (const row of arr) {
        const rawName = row["고객명"] || "";
        const { cleanedName, guessedLastName, guessedFirstName, flags } = classifyName(rawName);
        allConsultations.push({
          designerSlug: d.slug,
          designerName: d.name,
          designerTitle: d.title,
          rawName,
          cleanedName,
          guessedLastName,
          guessedFirstName,
          nameFlags: flags,
          ...row,
        });
      }
    } catch (e) {
      console.error(`   ❌ 상담 fetch 실패: ${e.message}`);
    }

    // treatments
    try {
      const r = await fetchAction("treatments", d.name);
      const arr = r.treatments || [];
      console.log(`   시술: ${arr.length}건`);
      for (const row of arr) {
        const rawName = row["고객명"] || row["customerName"] || "";
        const { cleanedName, guessedLastName, guessedFirstName, flags } = classifyName(rawName);
        allTreatments.push({
          designerSlug: d.slug,
          designerName: d.name,
          designerTitle: d.title,
          rawName,
          cleanedName,
          guessedLastName,
          guessedFirstName,
          nameFlags: flags,
          ...row,
        });
      }
    } catch (e) {
      console.error(`   ❌ 시술 fetch 실패: ${e.message}`);
    }

    // reviews
    try {
      const r = await fetchAction("reviews", d.name);
      const arr = r.reviews || [];
      console.log(`   리뷰: ${arr.length}건`);
      for (const row of arr) {
        const rawName = row["고객명"] || row["customerName"] || "";
        const { cleanedName, guessedLastName, guessedFirstName, flags } = classifyName(rawName);
        allReviews.push({
          designerSlug: d.slug,
          designerName: d.name,
          designerTitle: d.title,
          rawName,
          cleanedName,
          guessedLastName,
          guessedFirstName,
          nameFlags: flags,
          ...row,
        });
      }
    } catch (e) {
      console.error(`   ❌ 리뷰 fetch 실패: ${e.message}`);
    }
  }

  // 요약 통계
  const anomalies = allConsultations.filter((c) => c.nameFlags.isAnomaly);
  console.log();
  console.log("📈 수집 결과 합계");
  console.log(`   상담 ${allConsultations.length}건 / 시술 ${allTreatments.length}건 / 리뷰 ${allReviews.length}건`);
  console.log(`   상담 중 이름 이상치: ${anomalies.length}건 (${(anomalies.length / Math.max(1, allConsultations.length) * 100).toFixed(1)}%)`);
  console.log(`     - 빈 이름: ${anomalies.filter(a => a.nameFlags.isEmpty).length}`);
  console.log(`     - 1자 닉네임: ${anomalies.filter(a => a.nameFlags.isShort).length}`);
  console.log(`     - 의심 키워드(테스트 등): ${anomalies.filter(a => a.nameFlags.isSuspect).length}`);
  console.log(`     - 비한글 포함: ${anomalies.filter(a => a.nameFlags.hasNonHangul).length}`);
  console.log();

  // 파일 저장
  const dateStr = new Date().toISOString().slice(0, 10);
  const outDir = path.resolve("export");
  if (!fs.existsSync(outDir)) fs.mkdirSync(outDir, { recursive: true });
  const outFile = path.join(outDir, `haio-export-${dateStr}.json`);

  const payload = {
    meta: {
      exportedAt: new Date().toISOString(),
      source: "HAIO v1 (ACTI Google Sheets)",
      designers: DESIGNERS,
      counts: {
        consultations: allConsultations.length,
        treatments: allTreatments.length,
        reviews: allReviews.length,
      },
      nameAnomalies: {
        total: anomalies.length,
        empty: anomalies.filter(a => a.nameFlags.isEmpty).length,
        short: anomalies.filter(a => a.nameFlags.isShort).length,
        suspect: anomalies.filter(a => a.nameFlags.isSuspect).length,
        nonHangul: anomalies.filter(a => a.nameFlags.hasNonHangul).length,
      },
    },
    consultations: allConsultations,
    treatments: allTreatments,
    reviews: allReviews,
  };

  fs.writeFileSync(outFile, JSON.stringify(payload, null, 2), "utf8");
  console.log(`✅ 저장 완료: ${outFile}`);
  console.log(`   파일 크기: ${(fs.statSync(outFile).size / 1024).toFixed(1)} KB`);
}

main().catch((e) => {
  console.error("❌ export 실패:", e);
  process.exit(1);
});
