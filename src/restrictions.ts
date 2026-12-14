import { getDb } from "./db";

export type RestrictionType = "allergy" | "intolerance" | "dislike";

export type Restriction = {
  id: number;
  patient_id: number;
  food_id: number | null;
  food_group_id: number | null;
  custom_name: string | null;
  type: RestrictionType;
  note: string | null;
  food_name: string | null;
  group_name: string | null;
};

export type RestrictionInput = {
  patient_id: number;
  food_id: number | null;
  food_group_id: number | null;
  custom_name: string | null;
  type: RestrictionType;
  note: string | null;
};

export const RESTRICTION_TYPES: RestrictionType[] = ["allergy", "intolerance", "dislike"];

export const RESTRICTION_LABELS: Record<RestrictionType, { one: string; many: string; icon: string }> = {
  allergy: { one: "Alergia", many: "Alergias", icon: "🚫" },
  intolerance: { one: "Intolerancia", many: "Intolerancias", icon: "⚠️" },
  dislike: { one: "No le gusta", many: "No le gusta", icon: "👎" },
};

export function restrictionName(r: Pick<Restriction, "food_name" | "group_name" | "custom_name">): string {
  if (r.food_name) return r.food_name;
  if (r.group_name) return `Todo el grupo: ${r.group_name}`;
  return r.custom_name ?? "";
}

export async function listRestrictions(patientId: number): Promise<Restriction[]> {
  const db = await getDb();
  return db.select<Restriction[]>(
    `SELECT r.*, f.name AS food_name, g.name AS group_name
       FROM restrictions r
       LEFT JOIN foods f ON f.id = r.food_id
       LEFT JOIN food_groups g ON g.id = r.food_group_id
      WHERE r.patient_id = $1
      ORDER BY COALESCE(f.name, g.name, r.custom_name) COLLATE NOCASE`,
    [patientId],
  );
}

export async function createRestriction(input: RestrictionInput): Promise<void> {
  const db = await getDb();
  await db.execute(
    `INSERT INTO restrictions (patient_id, food_id, food_group_id, custom_name, type, note)
     VALUES ($1, $2, $3, $4, $5, $6)`,
    [input.patient_id, input.food_id, input.food_group_id, input.custom_name, input.type, input.note],
  );
}

export async function deleteRestriction(id: number): Promise<void> {
  const db = await getDb();
  await db.execute("DELETE FROM restrictions WHERE id = $1", [id]);
}
