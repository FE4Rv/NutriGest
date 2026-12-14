import { getDb } from "./db";

export type Condition = { id: number; name: string; icon: string; color: string };
export type ConditionInput = Omit<Condition, "id">;
export type PatientCondition = { condition_id: number; details: string | null };

export const CONDITION_ICONS = [
  "🩸", "🤰", "❤️", "🌾", "🥛", "🦋", "🫀", "🧠", "🦴", "💊",
  "⚖️", "🍬", "🧂", "🥜", "🏃", "👶", "🫁", "🩺", "⭐", "⚠️",
];

export const CONDITION_COLORS = [
  "#c0392b", "#d35400", "#b7950b", "#2f6f62", "#2471a3", "#8e44ad", "#c2185b", "#5f6b69",
];

export async function listConditions(): Promise<Condition[]> {
  const db = await getDb();
  return db.select<Condition[]>("SELECT id, name, icon, color FROM conditions ORDER BY name COLLATE NOCASE");
}

export async function createCondition(input: ConditionInput): Promise<void> {
  const db = await getDb();
  await db.execute("INSERT INTO conditions (name, icon, color) VALUES ($1, $2, $3)", [
    input.name.trim(),
    input.icon,
    input.color,
  ]);
}

export async function updateCondition(id: number, input: ConditionInput): Promise<void> {
  const db = await getDb();
  await db.execute("UPDATE conditions SET name = $1, icon = $2, color = $3 WHERE id = $4", [
    input.name.trim(),
    input.icon,
    input.color,
    id,
  ]);
}

export async function deleteCondition(id: number): Promise<void> {
  const db = await getDb();
  await db.execute("DELETE FROM conditions WHERE id = $1", [id]);
}

export async function countPatientsWithCondition(id: number): Promise<number> {
  const db = await getDb();
  const rows = await db.select<{ n: number }[]>(
    "SELECT COUNT(*) AS n FROM patient_conditions WHERE condition_id = $1",
    [id],
  );
  return rows[0]?.n ?? 0;
}

export async function listPatientConditions(patientId: number): Promise<PatientCondition[]> {
  const db = await getDb();
  return db.select<PatientCondition[]>(
    "SELECT condition_id, details FROM patient_conditions WHERE patient_id = $1",
    [patientId],
  );
}

export async function listPatientConditionBadges(patientId: number): Promise<Condition[]> {
  const db = await getDb();
  return db.select<Condition[]>(
    `SELECT c.id, c.name, c.icon, c.color
       FROM patient_conditions pc
       JOIN conditions c ON c.id = pc.condition_id
      WHERE pc.patient_id = $1
      ORDER BY c.name COLLATE NOCASE`,
    [patientId],
  );
}

export async function addPatientCondition(patientId: number, conditionId: number): Promise<void> {
  const db = await getDb();
  await db.execute(
    "INSERT OR IGNORE INTO patient_conditions (patient_id, condition_id) VALUES ($1, $2)",
    [patientId, conditionId],
  );
}

export async function updatePatientConditionDetails(
  patientId: number,
  conditionId: number,
  details: string,
): Promise<void> {
  const db = await getDb();
  await db.execute(
    "UPDATE patient_conditions SET details = $1 WHERE patient_id = $2 AND condition_id = $3",
    [details.trim() === "" ? null : details.trim(), patientId, conditionId],
  );
}

export async function removePatientCondition(patientId: number, conditionId: number): Promise<void> {
  const db = await getDb();
  await db.execute("DELETE FROM patient_conditions WHERE patient_id = $1 AND condition_id = $2", [
    patientId,
    conditionId,
  ]);
}
