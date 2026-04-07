export interface Designer {
  id: string;
  name: string;
  title: string;
  email: string;
  instagram: string;
  slug: string;
  specialties: string[];
  defaultSurveyType: string;
}

export interface SalonTheme {
  accentColor: string;
}

export interface Salon {
  id: string;
  name: string;
  displayName: string;
  accessCode: string;
  webhookUrl: string;
  designers: Record<string, Designer>;
  defaultSurveyType: string;
  theme: SalonTheme;
}
