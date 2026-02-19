import AsyncStorage from "@react-native-async-storage/async-storage";

export interface Medication {
  id: string;
  name: string;
  dosage: string;
  frequency: "daily" | "twice_daily" | "weekly" | "as_needed";
  times: string[]; // e.g. ["08:00", "20:00"]
  notes: string;
  color: string;
  active: boolean;
  createdAt: string;
}

export interface LogEntry {
  id: string;
  medicationId: string;
  takenAt: string;
  scheduled: string;
}

const MEDICATIONS_KEY = "pill_reminder_medications";
const LOG_KEY = "pill_reminder_log";

export async function getMedications(): Promise<Medication[]> {
  const data = await AsyncStorage.getItem(MEDICATIONS_KEY);
  return data ? JSON.parse(data) : [];
}

export async function saveMedication(med: Medication): Promise<void> {
  const meds = await getMedications();
  const idx = meds.findIndex((m) => m.id === med.id);
  if (idx >= 0) {
    meds[idx] = med;
  } else {
    meds.push(med);
  }
  await AsyncStorage.setItem(MEDICATIONS_KEY, JSON.stringify(meds));
}

export async function deleteMedication(id: string): Promise<void> {
  const meds = await getMedications();
  await AsyncStorage.setItem(
    MEDICATIONS_KEY,
    JSON.stringify(meds.filter((m) => m.id !== id))
  );
}

export async function getLog(): Promise<LogEntry[]> {
  const data = await AsyncStorage.getItem(LOG_KEY);
  return data ? JSON.parse(data) : [];
}

export async function logDose(entry: LogEntry): Promise<void> {
  const log = await getLog();
  log.push(entry);
  await AsyncStorage.setItem(LOG_KEY, JSON.stringify(log));
}

export async function getTodayLog(): Promise<LogEntry[]> {
  const log = await getLog();
  const today = new Date().toISOString().split("T")[0];
  return log.filter((e) => e.takenAt.startsWith(today));
}
