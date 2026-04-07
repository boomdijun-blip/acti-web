import type { Designer, Salon } from "./types";

export type { Designer, Salon, SalonTheme } from "./types";

export const salons: Record<string, Salon> = {
  acti: {
    id: "acti",
    name: "ACTI",
    displayName: "ACTI Hair Studio",
    accessCode: "1234",
    webhookUrl: process.env.SHEETS_WEBHOOK_URL_ACTI || process.env.SHEETS_WEBHOOK_URL || "",
    designers: {
      junseo: { id: "junseo", name: "준서", title: "원장", email: "boomdijun@gmail.com", instagram: "acti.junseo", slug: "junseo", specialties: ["general"], defaultSurveyType: "general" },
      dohee: { id: "dohee", name: "도희", title: "실장", email: "kdh9073@naver.com", instagram: "acti.dohee", slug: "dohee", specialties: ["general"], defaultSurveyType: "general" },
      minjae: { id: "minjae", name: "민재", title: "디자이너", email: "", instagram: "acti.min", slug: "minjae", specialties: ["general"], defaultSurveyType: "general" },
      woosung: { id: "woosung", name: "우성", title: "디자이너", email: "", instagram: "acti.uou", slug: "woosung", specialties: ["general"], defaultSurveyType: "general" },
    },
    defaultSurveyType: "general",
    theme: { accentColor: "#A8C4E0" },
  },
  suremood: {
    id: "suremood",
    name: "SUREMOOD",
    displayName: "슈어무드 맨즈샵",
    accessCode: "1423",
    webhookUrl: process.env.SHEETS_WEBHOOK_URL_SUREMOOD || "",
    designers: {
      doha: { id: "doha", name: "도하", title: "원장", email: "", instagram: "", slug: "doha", specialties: ["mens"], defaultSurveyType: "mens" },
    },
    defaultSurveyType: "mens",
    theme: { accentColor: "#5B9BD5" },
  },
};

export function getSalon(id: string): Salon | undefined { return salons[id]; }
export function findSalonByCode(code: string): Salon | undefined {
  return Object.values(salons).find(s => s.accessCode === code);
}
export function getAllSalonIds(): string[] { return Object.keys(salons); }
export function getDesignerWithSalon(salonId: string, designerSlug: string) {
  const salon = salons[salonId];
  if (!salon) return undefined;
  const designer = salon.designers[designerSlug];
  if (!designer) return undefined;
  return { salon, designer };
}
export function getWebhookUrl(salonId: string): string {
  return salons[salonId]?.webhookUrl || process.env.SHEETS_WEBHOOK_URL || "";
}
export function findSalonForDesigner(slug: string): string | null {
  for (const [salonId, salon] of Object.entries(salons)) {
    if (salon.designers[slug]) return salonId;
  }
  return null;
}
