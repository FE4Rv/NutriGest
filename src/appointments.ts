import { getDb } from "./db";

export type Appointment = {
  id: number;
  patient_id: number;
  starts_at: string;
  duration_min: number;
  notes: string | null;
  first_name: string;
  last_name: string;
};

export type AppointmentInput = {
  patient_id: number;
  starts_at: string;
  duration_min: number;
  notes: string | null;
};

export const DURATION_OPTIONS = [15, 30, 45, 60, 90];

export const appointmentDate = (a: Pick<Appointment, "starts_at">) => a.starts_at.slice(0, 10);
export const appointmentTime = (a: Pick<Appointment, "starts_at">) => a.starts_at.slice(11, 16);

export async function listAppointments(fromDate: string, toDateExclusive: string): Promise<Appointment[]> {
  const db = await getDb();
  return db.select<Appointment[]>(
    `SELECT a.*, p.first_name, p.last_name
       FROM appointments a
       JOIN patients p ON p.id = a.patient_id
      WHERE a.starts_at >= $1 AND a.starts_at < $2
      ORDER BY a.starts_at`,
    [fromDate, toDateExclusive],
  );
}

export async function getNextAppointment(patientId: number, nowIso: string): Promise<Appointment | null> {
  const db = await getDb();
  const rows = await db.select<Appointment[]>(
    `SELECT a.*, p.first_name, p.last_name
       FROM appointments a
       JOIN patients p ON p.id = a.patient_id
      WHERE a.patient_id = $1 AND a.starts_at >= $2
      ORDER BY a.starts_at
      LIMIT 1`,
    [patientId, nowIso],
  );
  return rows[0] ?? null;
}

export async function createAppointment(input: AppointmentInput): Promise<void> {
  const db = await getDb();
  await db.execute(
    "INSERT INTO appointments (patient_id, starts_at, duration_min, notes) VALUES ($1, $2, $3, $4)",
    [input.patient_id, input.starts_at, input.duration_min, input.notes],
  );
}

export async function updateAppointment(id: number, input: AppointmentInput): Promise<void> {
  const db = await getDb();
  await db.execute(
    "UPDATE appointments SET patient_id = $1, starts_at = $2, duration_min = $3, notes = $4 WHERE id = $5",
    [input.patient_id, input.starts_at, input.duration_min, input.notes, id],
  );
}

export async function deleteAppointment(id: number): Promise<void> {
  const db = await getDb();
  await db.execute("DELETE FROM appointments WHERE id = $1", [id]);
}
