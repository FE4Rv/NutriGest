import { getDb } from "./db";

export type Sex = "female" | "male" | "other";
export type PatientStatus = "active" | "archived";

export type Patient = {
  id: number;
  first_name: string;
  last_name: string;
  birth_date: string | null;
  sex: Sex | null;
  phone: string | null;
  email: string | null;
  notes: string | null;
  status: PatientStatus;
  created_at: string;
  updated_at: string;
};

export type PatientInput = Pick<
  Patient,
  "first_name" | "last_name" | "birth_date" | "sex" | "phone" | "email" | "notes"
>;

export type PatientConditionBadge = {
  patient_id: number;
  name: string;
  icon: string;
  color: string;
};

export type PatientListItem = Patient & { conditions: PatientConditionBadge[] };

export const SEX_LABELS: Record<Sex, string> = {
  female: "Mujer",
  male: "Hombre",
  other: "Otro",
};

const emptyToNull = (v: string | null) => (v && v.trim() !== "" ? v.trim() : null);

export async function listPatients(status: PatientStatus): Promise<PatientListItem[]> {
  const db = await getDb();
  const patients = await db.select<Patient[]>(
    "SELECT * FROM patients WHERE status = $1 ORDER BY last_name COLLATE NOCASE, first_name COLLATE NOCASE",
    [status],
  );
  const badges = await db.select<PatientConditionBadge[]>(
    `SELECT pc.patient_id, c.name, c.icon, c.color
       FROM patient_conditions pc
       JOIN conditions c ON c.id = pc.condition_id
       JOIN patients p ON p.id = pc.patient_id
      WHERE p.status = $1
      ORDER BY c.name`,
    [status],
  );
  const byPatient = new Map<number, PatientConditionBadge[]>();
  for (const b of badges) {
    byPatient.set(b.patient_id, [...(byPatient.get(b.patient_id) ?? []), b]);
  }
  return patients.map((p) => ({ ...p, conditions: byPatient.get(p.id) ?? [] }));
}

export async function listAllPatients(): Promise<Patient[]> {
  const db = await getDb();
  return db.select<Patient[]>(
    "SELECT * FROM patients ORDER BY status, last_name COLLATE NOCASE, first_name COLLATE NOCASE",
  );
}

export async function getPatient(id: number): Promise<Patient | null> {
  const db = await getDb();
  const rows = await db.select<Patient[]>("SELECT * FROM patients WHERE id = $1", [id]);
  return rows[0] ?? null;
}

function toParams(input: PatientInput) {
  return [
    input.first_name.trim(),
    input.last_name.trim(),
    emptyToNull(input.birth_date),
    input.sex,
    emptyToNull(input.phone),
    emptyToNull(input.email),
    emptyToNull(input.notes),
  ];
}

export async function createPatient(input: PatientInput): Promise<number> {
  const db = await getDb();
  const result = await db.execute(
    `INSERT INTO patients (first_name, last_name, birth_date, sex, phone, email, notes)
     VALUES ($1, $2, $3, $4, $5, $6, $7)`,
    toParams(input),
  );
  return Number(result.lastInsertId);
}

export async function updatePatient(id: number, input: PatientInput): Promise<void> {
  const db = await getDb();
  await db.execute(
    `UPDATE patients
        SET first_name = $1, last_name = $2, birth_date = $3, sex = $4,
            phone = $5, email = $6, notes = $7, updated_at = datetime('now', 'localtime')
      WHERE id = $8`,
    [...toParams(input), id],
  );
}

export async function setPatientStatus(id: number, status: PatientStatus): Promise<void> {
  const db = await getDb();
  await db.execute(
    "UPDATE patients SET status = $1, updated_at = datetime('now', 'localtime') WHERE id = $2",
    [status, id],
  );
}

export async function deletePatient(id: number): Promise<void> {
  const db = await getDb();
  await db.execute("DELETE FROM patients WHERE id = $1", [id]);
}

export function fullName(p: Pick<Patient, "first_name" | "last_name">): string {
  return `${p.first_name} ${p.last_name}`.trim();
}

export function ageFromBirthDate(birthDate: string | null, today = new Date()): number | null {
  if (!birthDate) return null;
  const [y, m, d] = birthDate.split("-").map(Number);
  if (!y || !m || !d) return null;
  let age = today.getFullYear() - y;
  if (today.getMonth() + 1 < m || (today.getMonth() + 1 === m && today.getDate() < d)) age--;
  return age >= 0 ? age : null;
}
