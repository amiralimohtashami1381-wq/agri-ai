export function getApiBase(): string {
  if (process.env.NEXT_PUBLIC_API_URL) {
    return process.env.NEXT_PUBLIC_API_URL;
  }
  if (typeof window !== "undefined") {
    const isNative = Boolean(
      (window as unknown as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor?.isNativePlatform?.()
    );
    if (isNative) {
      return "https://1696afebe15df6.app.lhr.life";
    }
    return `http://${window.location.hostname}:8000`;
  }
  return "http://localhost:8000";
}

export interface DiagnosisStructuredResult {
  is_conversational?: boolean;
  conversational_reply?: string | null;
  plant_name: string;
  primary_diagnosis: string;
  confidence_percent: number;
  alternative_diagnosis: string | null;
  needs_expert_referral: boolean;
  probable_cause: string;
  immediate_actions: string[];
  care_and_prevention: string;
  follow_up_questions: string[];
}

export interface DiagnosisResponse {
  record_id: number;
  mode: string;
  rag_sources: string[];
  result: DiagnosisStructuredResult;
}

export interface SubstrateNutrition {
  soil_mix: string;
  ph_range: string;
  fertilizer_type: string;
  fertilizer_schedule_growth: string;
  fertilizer_schedule_dormant: string;
}

export interface PlantSpecies {
  id: number;
  persian_name: string;
  scientific_name: string;
  market_aliases: string;
  category: string;
  light_requirement: string;
  temperature_range: string;
  humidity_requirement: string;
  watering_interval_summer_days: number;
  watering_interval_winter_days: number;
  toxic_to_pets: boolean;
  propagation_method: string;
  repotting_guide: string;
  pruning_guide: string;
  common_pests_diseases: string;
  notes: string;
  substrate: SubstrateNutrition | null;
}

export interface Reminder {
  id: number;
  user_plant_id: number;
  task_type: string;
  title: string;
  interval_days: number;
  next_due_at: string;
  is_active: boolean;
}

export interface UserPlant {
  id: number;
  species_id: number | null;
  nickname: string;
  pot_material: string;
  light_direction: string;
  last_watered_at: string | null;
  reminders: Reminder[];
}

export interface DiagnosisHistoryItem {
  id: number;
  user_plant_id: number | null;
  plant_name: string;
  primary_diagnosis: string;
  confidence_percent: number;
  alternative_diagnosis: string | null;
  user_notes: string;
  created_at: string;
}

export interface AuthUser {
  user_id: number;
  email: string;
  full_name: string;
  avatar_url?: string | null;
}

const USER_PROFILE_STORAGE = "agri_ai_user_profile";

export function getStoredUser(): AuthUser | null {
  if (typeof window === "undefined") return null;
  const raw = localStorage.getItem(USER_PROFILE_STORAGE);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as AuthUser;
  } catch {
    return null;
  }
}

export function setStoredUser(user: AuthUser | null): void {
  if (typeof window === "undefined") return;
  if (user) {
    localStorage.setItem(USER_PROFILE_STORAGE, JSON.stringify(user));
  } else {
    localStorage.removeItem(USER_PROFILE_STORAGE);
  }
  window.dispatchEvent(new Event("agri-auth-changed"));
}

export async function googleLogin(idToken: string): Promise<AuthUser> {
  const res = await fetch(`${getApiBase()}/api/auth/google`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ id_token: idToken }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || "خطا در ورود با ایمیل گوگل");
  }
  const data = (await res.json()) as AuthUser;
  setStoredUser(data);
  return data;
}

export async function diagnosePlant(formData: FormData): Promise<DiagnosisResponse> {
  const res = await fetch(`${getApiBase()}/api/diagnose`, {
    method: "POST",
    body: formData,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || "خطا در ارتباط با سرور تشخیص");
  }
  return res.json();
}

export async function sendFeedback(recordId: number, helpful: boolean): Promise<void> {
  await fetch(`${getApiBase()}/api/diagnose/${recordId}/feedback`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ helpful }),
  });
}

export async function fetchCatalog(q = ""): Promise<PlantSpecies[]> {
  const url = q
    ? `${getApiBase()}/api/plants/catalog?q=${encodeURIComponent(q)}`
    : `${getApiBase()}/api/plants/catalog`;
  const res = await fetch(url);
  if (!res.ok) throw new Error("خطا در دریافت دانشنامه گیاهان");
  return res.json();
}

export async function fetchGithubKnowledgeStatus(
  refresh = false
): Promise<{ source: string; plantsCount: number; version?: string }> {
  const res = await fetch(`${getApiBase()}/api/plants/github-kb?refresh=${refresh}`);
  if (!res.ok) throw new Error("خطا در دریافت پایگاه دانش گیت‌هاب");
  const json = await res.json();
  return {
    source: json.source,
    version: "1.0.0",
    plantsCount: Array.isArray(json.data?.plants) ? json.data.plants.length : 0,
  };
}

export async function fetchMyPlants(): Promise<UserPlant[]> {
  const res = await fetch(`${getApiBase()}/api/plants/my`);
  if (!res.ok) throw new Error("خطا در دریافت لیست گلدان‌ها");
  return res.json();
}

export async function addMyPlant(payload: {
  species_id: number | null;
  nickname: string;
  pot_material: string;
  light_direction: string;
}): Promise<UserPlant> {
  const res = await fetch(`${getApiBase()}/api/plants/my`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error("خطا در ثبت گلدان");
  return res.json();
}

export async function waterPlant(plantId: number): Promise<UserPlant> {
  const res = await fetch(`${getApiBase()}/api/plants/my/${plantId}/water`, {
    method: "POST",
  });
  if (!res.ok) throw new Error("خطا در ثبت آبیاری");
  return res.json();
}

export async function fetchPotDiagnoses(plantId: number): Promise<DiagnosisHistoryItem[]> {
  const res = await fetch(`${getApiBase()}/api/plants/my/${plantId}/diagnoses`);
  if (!res.ok) throw new Error("خطا در دریافت تاریخچه تشخیص گلدان");
  return res.json();
}

export async function deleteMyPlant(plantId: number): Promise<void> {
  const res = await fetch(`${getApiBase()}/api/plants/my/${plantId}`, {
    method: "DELETE",
  });
  if (!res.ok) throw new Error("خطا در حذف گلدان");
}
