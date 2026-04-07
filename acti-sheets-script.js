// ============================================================
// ACTI 스프레드시트 연동 - Google Apps Script (v4)
// ============================================================

// ── 코드값 → 한글 변환 ──
var KR = {
  visitType: { "new": "신규", "return": "재방문" },
  lastVisit: { within1: "1개월 이내", "1to2": "1~2개월", "2to3": "2~3개월", "3to6": "3~6개월", over6: "6개월 이상" },
  lastSatisfaction: { satisfied: "만족", unsatisfied: "불만족" },
  returnReason: { designer: "디자이너", consultation: "상담", result: "시술 결과", durability: "유지력", convenience: "편의성", other: "기타" },
  currentState: { good: "양호", slight: "조금 불편", bad: "많이 불편" },
  discomfort: { none: "없음", styling: "손질 어려움", shape: "스타일 무너짐", volume: "컬/볼륨 안됨", color: "색 빠짐", grown: "많이 자람", heavy: "무거움", hard: "손질 어려움", boring: "지루함", damage: "손상", styling_hard: "손질 어려움", shape_lost: "무너짐", volume_lost: "볼륨 안됨", color_faded: "색 빠짐", too_short: "너무 짧음", not_expected: "기대와 다름", other: "기타" },
  todayGoal: { same: "같은 시술", similar: "비슷+변화", change: "다른 스타일", consult: "상담 후 결정", maintain: "유지", fix: "수정", trim: "정돈만", different: "다른 스타일" },
  longAbsenceReason: { abroad: "해외/출장", far: "거리 멀어서", busy: "바빠서", booking: "예약 어려움", other_salon: "다른 곳 다녀봄", no_need: "필요 없었음", other: "기타" },
  lastMemory: { good: "좋은 기억", normal: "보통", bad: "아쉬움", forgot: "기억 안 남" },
  channel: { instagram: "인스타그램", youtube: "유튜브·틱톡", referral: "지인 소개", naver: "네이버 검색", nearby: "근처" },
  goal: { have_style: "스타일 확정", want_change: "변화 탐색", saw_content: "컨텐츠 참고", just_time: "관리 시기", consult: "상담 후 결정" },
  worried: { yes: "걱정됨", no: "확신" },
  priority: { easy_care: "관리 편하게", mood: "분위기 변화", work_safe: "직장 무난", impact: "확 변화" },
  feeling: { light: "가볍고 시원한", soft: "부드럽고 자연스러운", clean: "단정하고 깔끔한", bold: "확 달라 보이게" },
  changeOrNot: { change: "변화 원함", trim: "정돈만", trust: "맡김" },
  consultHint: { cut: "커트", color: "염색", perm: "펌", total: "전체", none: "미정" },
  ageGroup: { "10s": "10대", "20s": "20대", "30s": "30대", "40s": "40대", "50s": "50대 이상" },
  gender: { male: "남성", female: "여성" },
  hairLength: { m_very_short: "이마 중간 이상 (매우 짧음)", m_short: "눈썹 위", m_eyebrow: "눈썹 정도", m_eye: "눈썹 아래 ~ 눈", m_nose: "코 ~ 입술", m_long: "입술 아래 (장발)", f_very_short: "숏컷 (귀 위)", f_short: "단발 (귀 ~ 턱)", f_medium: "중단발 (턱 ~ 어깨)", f_long: "긴머리 (어깨 ~ 가슴)", f_very_long: "매우 김 (가슴 아래)" },
  hairType: { thin: "가늘고 적음", normal: "보통", thick: "굵고 많음", curly: "곱슬" },
  recentTreatment: { none: "없음", color: "염색", perm: "펌", bleach: "탈색", clinic: "클리닉" },
  scalpIssue: { none: "없음", sensitive: "두피 예민", allergy: "약품 알레르기", hairloss: "탈모 걱정", damage: "손상 심함" },
  restriction: { none: "없음", formal: "단정해야 함", active: "관리 편해야 함" },
  maintainWhat: { length: "길이 다듬기", condition: "상태 관리", color: "염색", overall: "전체 정돈" },
  matchLevel: { same: "거의 같음", partial: "조금 달랐음", different: "많이 달랐음" },
  customerReaction: { very_satisfied: "매우 만족", satisfied: "만족", neutral: "보통", unsatisfied: "불만족" }
};

function kr(category, val) {
  if (!val) return "";
  // 쉼표 구분 복수값
  if (String(val).indexOf(",") >= 0) {
    return String(val).split(",").map(function(v) { return kr(category, v.trim()); }).join(", ");
  }
  return (KR[category] && KR[category][val]) ? KR[category][val] : val;
}

// ── POST: 데이터 쓰기 ──
function doPost(e) {
  try {
    var data = JSON.parse(e.postData.contents);
    var ss = SpreadsheetApp.getActiveSpreadsheet();

    if (data.type === "consultation") writeConsultation(ss, data);
    else if (data.type === "treatment") writeTreatment(ss, data);
    else if (data.type === "review") writeReview(ss, data);
    else if (data.type === "updateTreatment") updateTreatment(ss, data);
    else if (data.type === "deleteTreatment") deleteTreatment(ss, data);
    else if (data.type === "setPassword") setPassword(ss, data);
    else if (data.type === "saveConfig") saveConfig(ss, data);

    return ContentService.createTextOutput(JSON.stringify({ success: true })).setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService.createTextOutput(JSON.stringify({ error: err.toString() })).setMimeType(ContentService.MimeType.JSON);
  }
}

// ── GET: 데이터 읽기 ──
function doGet(e) {
  try {
    var action = (e && e.parameter && e.parameter.action) ? e.parameter.action : "status";
    var designerName = (e && e.parameter && e.parameter.designer) ? e.parameter.designer : "";
    var ss = SpreadsheetApp.getActiveSpreadsheet();

    if (action === "status") {
      var sheets = ss.getSheets();
      var info = [];
      for (var i = 0; i < sheets.length; i++) info.push({ name: sheets[i].getName(), rows: sheets[i].getLastRow() });
      return jsonResponse({ status: "ok", message: "ACTI v4", sheets: info });
    }
    if (action === "consultations") return jsonResponse(readSheet(ss, "문진", designerName, 1));
    if (action === "treatments") return jsonResponse({ treatments: readSheetRaw(ss, "시술기록", designerName, 1) });
    if (action === "reviews") return jsonResponse({ reviews: readSheetRaw(ss, "리뷰", designerName, 1) });
    if (action === "getConfig") {
      var configSheet = ss.getSheetByName("설정");
      if (!configSheet) return jsonResponse({ config: null });
      var configRows = configSheet.getDataRange().getValues();
      for (var ci = 1; ci < configRows.length; ci++) {
        if (String(configRows[ci][0]).indexOf(designerName) >= 0) {
          var configStr = configRows[ci][2] ? String(configRows[ci][2]) : "";
          if (configStr) {
            try {
              return jsonResponse({ config: JSON.parse(configStr) });
            } catch (e) {
              return jsonResponse({ config: null });
            }
          }
          return jsonResponse({ config: null });
        }
      }
      return jsonResponse({ config: null });
    }
    if (action === "checkPassword") {
      var pw = e.parameter.password || "";
      var designer = designerName;
      var settingsSheet = ss.getSheetByName("설정");
      if (!settingsSheet) {
        settingsSheet = ss.insertSheet("설정");
        settingsSheet.appendRow(["디자이너", "비밀번호"]);
        settingsSheet.getRange(2, 1).setValue("준서 원장");
        settingsSheet.getRange(2, 2).setNumberFormat("@").setValue("1234");
        settingsSheet.getRange(3, 1).setValue("도희 실장");
        settingsSheet.getRange(3, 2).setNumberFormat("@").setValue("1234");
        settingsSheet.getRange(4, 1).setValue("민재 디자이너");
        settingsSheet.getRange(4, 2).setNumberFormat("@").setValue("1234");
        settingsSheet.getRange(5, 1).setValue("우성 디자이너");
        settingsSheet.getRange(5, 2).setNumberFormat("@").setValue("1234");
        settingsSheet.getRange(1, 1, 1, 2).setFontWeight("bold");
      }
      // 비밀번호 컬럼을 텍스트로 읽기
      var pwData = settingsSheet.getDataRange().getDisplayValues();
      for (var pi = 1; pi < pwData.length; pi++) {
        if (String(pwData[pi][0]).indexOf(designer) >= 0 && String(pwData[pi][1]) === pw) {
          return jsonResponse({ authenticated: true });
        }
      }
      return jsonResponse({ authenticated: false });
    }

    return jsonResponse({ error: "Unknown action" });
  } catch (err) {
    return jsonResponse({ error: err.toString() });
  }
}

function jsonResponse(data) {
  return ContentService.createTextOutput(JSON.stringify(data)).setMimeType(ContentService.MimeType.JSON);
}

// ── 시트 읽기 ──
function readSheet(ss, name, filter, col) { return { consultations: readSheetRaw(ss, name, filter, col) }; }

function readSheetRaw(ss, sheetName, designerFilter, designerCol) {
  var sheet = ss.getSheetByName(sheetName);
  if (!sheet) {
    var all = ss.getSheets();
    for (var s = 0; s < all.length; s++) if (all[s].getName().indexOf(sheetName) >= 0) { sheet = all[s]; break; }
  }
  if (!sheet || sheet.getLastRow() < 1) return [];

  var data = sheet.getDataRange().getValues();
  var firstCell = String(data[0][0]);
  var hasHeader = (firstCell === "접수시간" || firstCell === "기록시간" || firstCell === "작성시간");
  var headers = hasHeader ? data[0] : getDefaultHeaders(sheetName);
  var rows = hasHeader ? data.slice(1) : data;

  var result = [];
  for (var i = rows.length - 1; i >= 0; i--) {
    var row = rows[i];
    if (!row[0] && !row[1] && !row[2]) continue;
    if (designerFilter && row[designerCol] && String(row[designerCol]).indexOf(designerFilter) === -1) continue;

    var obj = {};
    for (var j = 0; j < headers.length && j < row.length; j++) {
      obj[headers[j]] = (row[j] !== null && row[j] !== undefined) ? String(row[j]) : "";
    }
    obj._rowIndex = hasHeader ? (i + 2) : (i + 1);
    result.push(obj);
  }
  return result;
}

function getDefaultHeaders(name) {
  if (name.indexOf("문진") >= 0) return CONSULTATION_HEADERS;
  if (name.indexOf("시술") >= 0) return TREATMENT_HEADERS;
  if (name.indexOf("리뷰") >= 0) return REVIEW_HEADERS;
  return [];
}

// ── 헤더 정의 ──
var CONSULTATION_HEADERS = [
  "접수시간", "디자이너", "고객명", "전화뒷자리", "방문유형", "마지막방문시점",
  "지난만족도", "재방문이유", "현재상태", "불편요소", "오늘방향",
  "장기부재이유", "지난시술기억",
  "유입경로", "목적", "스타일설명", "어울림걱정", "우선순위",
  "원하는느낌", "현재불편함", "유지항목", "참고컨텐츠", "변화여부", "상담힌트",
  "성별", "연령대", "머리길이", "모질", "시술이력", "두피특이사항", "스타일제약", "전달메시지", "문진ID",
  "설문타입"
];

var TREATMENT_HEADERS = [
  "기록시간", "디자이너", "고객명",
  "시술종류", "결제금액", "금액대", "약제메모",
  "다음방문주기", "문진일치도", "고객반응", "특이사항"
];

var REVIEW_HEADERS = [
  "작성시간", "디자이너", "고객명",
  "전체만족도", "기대일치도",
  "불편사항", "불편상세", "재방문의향", "한마디", "문진ID"
];

// ── 시트 보장 ──
function ensureSheet(ss, name, headers) {
  var sheet = ss.getSheetByName(name);
  if (!sheet) sheet = ss.insertSheet(name);
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(headers);
    sheet.getRange(1, 1, 1, headers.length).setFontWeight("bold");
  } else {
    var currentHeaders = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
    var needsUpdate = currentHeaders.length !== headers.length;
    if (!needsUpdate) {
      for (var i = 0; i < headers.length; i++) {
        if (String(currentHeaders[i]) !== headers[i]) { needsUpdate = true; break; }
      }
    }
    if (needsUpdate) {
      sheet.getRange(1, 1, 1, sheet.getLastColumn()).clear();
      for (var j = 0; j < headers.length; j++) {
        sheet.getRange(1, j + 1).setValue(headers[j]);
      }
      sheet.getRange(1, 1, 1, headers.length).setFontWeight("bold");
    }
  }
  return sheet;
}

// ── 문진 쓰기 (한글 변환) ──
function writeConsultation(ss, data) {
  var sheet = ensureSheet(ss, "문진", CONSULTATION_HEADERS);
  var a = data.answers;

  // 불편요소 통합 (여러 필드에서)
  var discomfortVal = a.discomfort1m || a.discomfort || a.discomfortMid || a.discomfortNew || "";
  if (Array.isArray(a.unhappyReason)) discomfortVal = a.unhappyReason.join(", ");

  // 오늘방향 통합
  var todayVal = a.todayGoal1mHappy || a.todayGoal1mUnhappy || a.todayGoalMid || a.todayGoal36 || a.todayGoalOver6 || a.goal || "";

  var phoneLast4 = String(a.phoneLast4 || "");
  // 0으로 시작하는 번호가 잘리지 않도록 4자리 맞춤
  while (phoneLast4.length > 0 && phoneLast4.length < 4) phoneLast4 = "0" + phoneLast4;

  sheet.appendRow([
    new Date().toLocaleString("ko-KR"),
    data.designerName || "",
    a.name || "",
    phoneLast4,
    kr("visitType", a.visitType),
    kr("lastVisit", a.lastVisit),
    kr("lastSatisfaction", a.lastSatisfaction),
    kr("returnReason", a.returnReason || a.returnReason36),
    kr("currentState", a.currentState),
    kr("discomfort", discomfortVal),
    kr("todayGoal", todayVal),
    kr("longAbsenceReason", a.longAbsenceReason),
    kr("lastMemory", a.lastMemory),
    kr("channel", a.channel),
    kr("goal", a.goal),
    a.styleDesc || "",
    kr("worried", a.worried || a.worriedContent),
    kr("priority", a.priority),
    kr("feeling", a.feeling),
    kr("discomfort", a.discomfortNew),
    Array.isArray(a.maintainWhat) ? a.maintainWhat.map(function(v) { return kr("maintainWhat", v); }).join(", ") : kr("maintainWhat", a.maintainWhat),
    a.contentRef || "",
    kr("changeOrNot", a.changeOrNot),
    kr("consultHint", a.consultHint),
    kr("gender", a.gender),
    kr("ageGroup", a.ageGroup),
    kr("hairLength", a.hairLength),
    kr("hairType", a.hairType),
    Array.isArray(a.recentTreatment) ? a.recentTreatment.map(function(v) { return kr("recentTreatment", v); }).join(", ") : kr("recentTreatment", a.recentTreatment),
    Array.isArray(a.scalpIssue) ? a.scalpIssue.map(function(v) { return kr("scalpIssue", v); }).join(", ") : kr("scalpIssue", a.scalpIssue),
    kr("restriction", a.restriction),
    a.message || "",
    data.consultationId || "",
    data.surveyType || "general"
  ]);

  // 전화뒷자리 셀을 텍스트 포맷으로 설정 (0으로 시작하는 번호 보호)
  var lastRow = sheet.getLastRow();
  sheet.getRange(lastRow, 4).setNumberFormat("@");
  sheet.getRange(lastRow, 4).setValue(phoneLast4);
}

// ── 시술기록 쓰기 (한글 변환) ──
function writeTreatment(ss, data) {
  var sheet = ensureSheet(ss, "시술기록", TREATMENT_HEADERS);

  sheet.appendRow([
    new Date().toLocaleString("ko-KR"),
    data.designerName || "",
    data.customerName || "",
    Array.isArray(data.procedures) ? data.procedures.join(", ") : (data.procedures || ""),
    data.price || "",
    data.priceRange || "",
    data.memo || "",
    data.nextVisitWeeks ? data.nextVisitWeeks + "주" : "",
    kr("matchLevel", data.matchLevel),
    kr("customerReaction", data.customerReaction),
    data.specialNote || ""
  ]);
}

// ── 리뷰 쓰기 ──
function writeReview(ss, data) {
  var sheet = ensureSheet(ss, "리뷰", REVIEW_HEADERS);

  sheet.appendRow([
    new Date().toLocaleString("ko-KR"),
    data.designerName || "",
    data.customerName || "",
    data.satisfaction || "",
    data.matchScore || "",
    Array.isArray(data.complaints) ? data.complaints.join(", ") : (data.complaints || ""),
    data.complaintDetail || "",
    data.revisit || "",
    data.feedback || "",
    data.consultationId || ""
  ]);
}

// ── 시술기록 수정 ──
function updateTreatment(ss, data) {
  var sheet = ss.getSheetByName("시술기록");
  if (!sheet) return;

  var rowIndex = Number(data.rowIndex);
  if (!rowIndex || rowIndex < 2) return;

  var values = [
    sheet.getRange(rowIndex, 1).getValue(), // 기록시간 유지
    data.designerName || sheet.getRange(rowIndex, 2).getValue(),
    data.customerName || sheet.getRange(rowIndex, 3).getValue(),
    Array.isArray(data.procedures) ? data.procedures.join(", ") : (data.procedures || ""),
    data.price || "",
    data.priceRange || "",
    data.memo || "",
    data.nextVisitWeeks ? data.nextVisitWeeks + "주" : "",
    kr("matchLevel", data.matchLevel),
    kr("customerReaction", data.customerReaction),
    data.specialNote || ""
  ];

  for (var i = 0; i < values.length; i++) {
    sheet.getRange(rowIndex, i + 1).setValue(values[i]);
  }
}

// ── 시술기록 삭제 ──
function deleteTreatment(ss, data) {
  var sheet = ss.getSheetByName("시술기록");
  if (!sheet) return;
  var rowIndex = Number(data.rowIndex);
  if (!rowIndex || rowIndex < 2) return;
  sheet.deleteRow(rowIndex);
}

// ── 비밀번호 설정 ──
function setPassword(ss, data) {
  var settingsSheet = ss.getSheetByName("설정");
  if (!settingsSheet) return;
  var rows = settingsSheet.getDataRange().getValues();
  for (var i = 1; i < rows.length; i++) {
    if (String(rows[i][0]).indexOf(data.designerName) >= 0) {
      // 텍스트 포맷으로 저장 (0으로 시작하는 비밀번호 보호)
      settingsSheet.getRange(i + 1, 2).setNumberFormat("@").setValue(String(data.newPassword));
      return;
    }
  }
}

// ── 질문 설정 저장 ──
function saveConfig(ss, data) {
  var sheet = ss.getSheetByName("설정");
  if (!sheet) return;
  // 설정 시트 헤더가 없으면 추가 (3번째 컬럼: 질문설정)
  if (sheet.getLastRow() === 0) return;
  var rows = sheet.getDataRange().getValues();
  // 헤더에 "질문설정" 컬럼 추가 (없을 경우)
  if (rows[0] && rows[0].length < 3) {
    sheet.getRange(1, 3).setValue("질문설정");
    sheet.getRange(1, 3).setFontWeight("bold");
  }
  for (var i = 1; i < rows.length; i++) {
    if (String(rows[i][0]).indexOf(data.designerName) >= 0) {
      sheet.getRange(i + 1, 3).setValue(JSON.stringify(data.config));
      return;
    }
  }
}
