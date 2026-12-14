import { getDb } from "./db";

export type Measurement = {
  id: number;
  patient_id: number;
  date: string;
  weight_kg: number | null;
  height_cm: number | null;
  fat_pct: number | null;
  muscle_pct: number | null;
  notes: string | null;
};

export type MeasurementInput = Omit<Measurement, "id">;

export async function listMeasurements(patientId: number): Promise<Measurement[]> {
  const db = await getDb();
  return db.select<Measurement[]>(
    "SELECT * FROM measurements WHERE patient_id = $1 ORDER BY date, id",
    [patientId],
  );
}

export async function createMeasurement(input: MeasurementInput): Promise<void> {
  const db = await getDb();
  await db.execute(
    `INSERT INTO measurements (patient_id, date, weight_kg, height_cm, fat_pct, muscle_pct, notes)
     VALUES ($1, $2, $3, $4, $5, $6, $7)`,
    [input.patient_id, input.date, input.weight_kg, input.height_cm, input.fat_pct, input.muscle_pct, input.notes],
  );
}

export async function updateMeasurement(id: number, input: MeasurementInput): Promise<void> {
  const db = await getDb();
  await db.execute(
    `UPDATE measurements
        SET date = $1, weight_kg = $2, height_cm = $3, fat_pct = $4, muscle_pct = $5, notes = $6
      WHERE id = $7`,
    [input.date, input.weight_kg, input.height_cm, input.fat_pct, input.muscle_pct, input.notes, id],
  );
}

export async function deleteMeasurement(id: number): Promise<void> {
  const db = await getDb();
  await db.execute("DELETE FROM measurements WHERE id = $1", [id]);
}

export function bmi(weightKg: number | null, heightCm: number | null): number | null {
  if (!weightKg || !heightCm) return null;
  const m = heightCm / 100;
  return weightKg / (m * m);
}

export function bmiCategory(value: number | null): string | null {
  if (value === null) return null;
  if (value < 18.5) return "Bajo peso";
  if (value < 25) return "Peso normal";
  if (value < 30) return "Sobrepeso";
  return "Obesidad";
}
