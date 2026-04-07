export const koreanMap: Record<string, string> = {
  // Hair lengths (male)
  m_very_short: '이마 중간 이상 (매우 짧음)', m_short: '눈썹 위', m_eyebrow: '눈썹 정도',
  m_eye: '눈썹 아래 ~ 눈', m_nose: '코 ~ 입술', m_long: '입술 아래 (장발)',
  // Hair lengths (female)
  f_very_short: '숏컷 (귀 위)', f_short: '단발 (귀~턱)', f_medium: '중단발 (턱~어깨)',
  f_long: '긴머리 (어깨~가슴)', f_very_long: '매우 김 (가슴 아래)',
  // Generic lengths
  very_short: '매우 짧음', above_eyebrow: '눈썹 위', eyebrow: '눈썹 정도',
  below_eye: '눈썹 아래~눈', nose_lip: '코~입술', long: '장발',
  twoblock: '투블럭', above_ear: '귀 위', cover_ear: '귀 덮는 정도',
  jaw: '턱선', below_jaw: '턱선 아래',
  ear_jaw: '귀~턱 (단발)', jaw_shoulder: '턱~어깨 (중단발)',
  below_shoulder: '어깨 아래', below_chest: '가슴 아래',

  // Survey types
  perm: '펌', color: '컬러(염색)', mens: '남성', womens: '여성', general: '일반',

  // Services
  cut_perm: '커트 + 펌', cut_only: '커트만', perm_only: '펌만', magic: '매직/셋팅',
  cut_color: '커트 + 염색', cut_bleach: '커트 + 탈색', color_only: '염색만',
  bleach_only: '탈색만', bleach_color: '탈색 + 염색',
  cut_downperm: '커트 + 다운펌', cut_azperm: '커트 + 애즈펌', cut_setting: '커트 + 셋팅펌',
  eyebrow_trim: '눈썹 정리', clinic: '클리닉',

  // Perm styles
  natural_wave: '자연스러운 웨이브', volume: '볼륨 펌', hippy: '히피펌/빌드펌',
  az: '애즈펌/가르마펌', setting: '셋팅펌/다운펌', s_curl: 'S컬/C컬',

  // Color styles
  tonedown: '톤다운', light_brown: '밝은 브라운', ash_gray: '애쉬/그레이',
  pink_red: '핑크/레드', vivid: '비비드', blonde: '금발/하이톤', balayage: '발레아쥬/옴브레',
  soft_brown: '부드러운 브라운',

  // Hair types
  thin: '가늘고 적음', normal: '보통', thick: '굵고 많음', curly: '곱슬',

  // Treatments / previous history
  none: '없어요', bleach: '탈색',

  // Scalp
  sensitive: '두피 예민', allergy: '약품 알레르기', hairloss: '탈모 걱정', damage: '손상 심함',

  // Gender
  male: '남성', female: '여성',

  // Visit type
  'new': '신규', 'return': '재방문',
  within1: '1개월 이내', '1to2': '1~2개월', '2to3': '2~3개월', '3to6': '3~6개월', over6: '6개월 이상',

  // Goals / direction
  have_style: '하고 싶은 스타일 있음', want_change: '변화 원함', saw_content: '컨텐츠 참고',
  just_time: '때가 된 것 같아서', consult: '상담 후 결정',
  maintain: '유지', fix: '수정', change: '변화', same: '같은 시술', similar: '비슷하게',
  trim: '정돈만', different: '다르게', trust: '맡길게요',

  // Satisfaction
  satisfied: '만족', unsatisfied: '불만족', very_satisfied: '매우 만족', neutral: '보통',

  // Moods / Feelings
  light: '가볍고 시원한', soft: '부드럽고 자연스러운', clean: '깔끔한', bold: '확 달라 보이고 싶어요',
  natural: '자연스러운', trendy: '트렌디한',

  // Discomfort
  styling: '손질 어려움', shape: '스타일 무너짐', grown: '많이 자람', heavy: '무거움',
  hard: '손질 어려움', boring: '지루함',
  styling_hard: '손질 어려움', shape_lost: '무너짐', volume_lost: '볼륨 안됨',
  color_faded: '색 빠짐', too_short: '너무 짧게 잘림', not_expected: '기대와 달랐음',

  // Channels
  instagram: '인스타그램', youtube: '유튜브·틱톡', referral: '지인 소개', naver: '네이버', nearby: '근처',

  // Return reasons
  designer: '디자이너가 좋아서', consultation: '상담이 좋아서', result: '결과가 좋아서',
  durability: '유지력', convenience: '편의성',

  // Long absence
  abroad: '해외/출장', far: '거리 멀어서', busy: '바빠서', booking: '예약 어려움',
  other_salon: '다른 곳 다녀봄', no_need: '필요 없었음',

  // Memory
  good: '좋은 기억', bad: '아쉬움', forgot: '기억 안 남',

  // Age
  '10s': '10대', '20s': '20대', '30s': '30대', '40s': '40대', '50s': '50대 이상',

  // Yes / No
  yes: '네', no: '아니요',

  // Restrictions
  formal: '단정해야 함', active: '관리 편해야 함',

  // Bangs
  up: '이마 드러내기', part: '가르마', down: '내림 (뱅)', any: '상관없어요',

  // Match level
  partial: '조금 달랐음',

  // Bleach history
  once: '1회', twice: '2~3회', many: '4회 이상', unknown: '모르겠어요',

  // Other
  other: '기타',
};

export function toKorean(value: string | undefined | null): string {
  if (!value) return '';
  // Handle comma-separated values
  if (value.includes(',')) {
    return value.split(',').map(v => toKorean(v.trim())).join(', ');
  }
  return koreanMap[value] || value;
}
