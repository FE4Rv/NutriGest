import { getDb } from "./db";
import { formatShortDate, todayIso } from "./dates";

export type Diet = {
  id: number;
  patient_id: number;
  title: string | null;
  start_date: string;
  notes: string | null;
  is_current: number;
};

export type DietMeal = {
  id: number;
  diet_id: number;
  day: number;
  position: number;
  name: string;
};

export type DietItem = {
  id: number;
  diet_meal_id: number;
  food_id: number | null;
  recipe_id: number | null;
  custom_name: string | null;
  grams: number | null;
  display_qty: string | null;
  note: string | null;
};

export type NewDietItem =
  | { kind: "food"; id: number; grams: number }
  | { kind: "recipe"; id: number; grams: number }
  | { kind: "custom"; name: string };

export const DAY_NAMES = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"];
export const DEFAULT_MEALS = ["Desayuno", "Media mañana", "Comida", "Merienda", "Cena"];

export const dietTitle = (d: Pick<Diet, "title" | "start_date">) =>
  d.title && d.title.trim() !== "" ? d.title : `Dieta del ${formatShortDate(d.start_date)}`;

export async function listDiets(patientId: number): Promise<Diet[]> {
  const db = await getDb();
  return db.select<Diet[]>(
    "SELECT * FROM diets WHERE patient_id = $1 ORDER BY is_current DESC, start_date DESC, id DESC",
    [patientId],
  );
}

export async function getDiet(id: number): Promise<Diet | null> {
  const db = await getDb();
  const rows = await db.select<Diet[]>("SELECT * FROM diets WHERE id = $1", [id]);
  return rows[0] ?? null;
}

export async function updateDiet(id: number, values: Pick<Diet, "title" | "start_date" | "notes">): Promise<void> {
  const db = await getDb();
  await db.execute("UPDATE diets SET title = $1, start_date = $2, notes = $3 WHERE id = $4", [
    values.title?.trim() || null,
    values.start_date,
    values.notes?.trim() || null,
    id,
  ]);
}

export async function setCurrentDiet(patientId: number, dietId: number): Promise<void> {
  const db = await getDb();
  await db.execute("UPDATE diets SET is_current = 0 WHERE patient_id = $1", [patientId]);
  await db.execute("UPDATE diets SET is_current = 1 WHERE id = $1", [dietId]);
}

export async function deleteDiet(id: number): Promise<void> {
  const db = await getDb();
  await db.execute("DELETE FROM diets WHERE id = $1", [id]);
}

async function insertCurrentDiet(patientId: number, title: string | null, notes: string | null): Promise<number> {
  const db = await getDb();
  await db.execute("UPDATE diets SET is_current = 0 WHERE patient_id = $1", [patientId]);
  const result = await db.execute(
    "INSERT INTO diets (patient_id, title, start_date, notes, is_current) VALUES ($1, $2, $3, $4, 1)",
    [patientId, title, todayIso(), notes],
  );
  return Number(result.lastInsertId);
}

export async function createDiet(patientId: number): Promise<number> {
  const db = await getDb();
  const dietId = await insertCurrentDiet(patientId, null, null);
  const values: string[] = [];
  const params: (number | string)[] = [];
  for (let day = 1; day <= 7; day++) {
    DEFAULT_MEALS.forEach((name, position) => {
      const n = params.length;
      values.push(`($${n + 1}, $${n + 2}, $${n + 3}, $${n + 4})`);
      params.push(dietId, day, position, name);
    });
  }
  await db.execute(`INSERT INTO diet_meals (diet_id, day, position, name) VALUES ${values.join(", ")}`, params);
  return dietId;
}

async function copyMealsAndItems(fromDietId: number, toDietId: number, fromDay?: number, toDay?: number) {
  const db = await getDb();
  const dayFilter = fromDay === undefined ? "" : " AND day = $3";
  const params: number[] = fromDay === undefined ? [toDietId, fromDietId] : [toDietId, fromDietId, fromDay];
  const targetDay = toDay === undefined ? "day" : `${Number(toDay)}`;
  await db.execute(
    `INSERT INTO diet_meals (diet_id, day, position, name)
     SELECT $1, ${targetDay}, position, name FROM diet_meals WHERE diet_id = $2${dayFilter} ORDER BY day, position`,
    params,
  );
  await db.execute(
    `INSERT INTO diet_meal_items (diet_meal_id, food_id, recipe_id, custom_name, grams, display_qty, note)
     SELECT nm.id, i.food_id, i.recipe_id, i.custom_name, i.grams, i.display_qty, i.note
       FROM diet_meal_items i
       JOIN diet_meals om ON om.id = i.diet_meal_id
       JOIN diet_meals nm ON nm.diet_id = $1
                         AND nm.day = ${toDay === undefined ? "om.day" : `${Number(toDay)}`}
                         AND nm.position = om.position
      WHERE om.diet_id = $2${fromDay === undefined ? "" : " AND om.day = $3"}
      ORDER BY i.id`,
    params,
  );
}

export async function duplicateDiet(dietId: number): Promise<number> {
  const source = await getDiet(dietId);
  if (!source) throw new Error("La dieta no existe");
  const newId = await insertCurrentDiet(source.patient_id, source.title, source.notes);
  await copyMealsAndItems(dietId, newId);
  return newId;
}

export async function copyDay(dietId: number, fromDay: number, toDays: number[]): Promise<void> {
  const db = await getDb();
  for (const toDay of toDays) {
    if (toDay === fromDay) continue;
    await db.execute("DELETE FROM diet_meals WHERE diet_id = $1 AND day = $2", [dietId, toDay]);
    await copyMealsAndItems(dietId, dietId, fromDay, toDay);
  }
}

export async function listMeals(dietId: number): Promise<DietMeal[]> {
  const db = await getDb();
  return db.select<DietMeal[]>("SELECT * FROM diet_meals WHERE diet_id = $1 ORDER BY day, position, id", [dietId]);
}

export async function listItems(dietId: number): Promise<DietItem[]> {
  const db = await getDb();
  return db.select<DietItem[]>(
    `SELECT i.* FROM diet_meal_items i
       JOIN diet_meals m ON m.id = i.diet_meal_id
      WHERE m.diet_id = $1
      ORDER BY i.id`,
    [dietId],
  );
}

export async function addMeal(dietId: number, day: number, name: string): Promise<void> {
  const db = await getDb();
  await db.execute(
    `INSERT INTO diet_meals (diet_id, day, position, name)
     SELECT $1, $2, COALESCE(MAX(position), -1) + 1, $3 FROM diet_meals WHERE diet_id = $1 AND day = $2`,
    [dietId, day, name],
  );
}

export async function renameMeal(id: number, name: string): Promise<void> {
  const db = await getDb();
  await db.execute("UPDATE diet_meals SET name = $1 WHERE id = $2", [name.trim(), id]);
}

export async function deleteMeal(id: number): Promise<void> {
  const db = await getDb();
  await db.execute("DELETE FROM diet_meals WHERE id = $1", [id]);
}

export async function swapMealPositions(a: DietMeal, b: DietMeal): Promise<void> {
  const db = await getDb();
  await db.execute("UPDATE diet_meals SET position = $1 WHERE id = $2", [b.position, a.id]);
  await db.execute("UPDATE diet_meals SET position = $1 WHERE id = $2", [a.position, b.id]);
}

export async function addItem(mealId: number, item: NewDietItem): Promise<void> {
  const db = await getDb();
  await db.execute(
    "INSERT INTO diet_meal_items (diet_meal_id, food_id, recipe_id, custom_name, grams) VALUES ($1, $2, $3, $4, $5)",
    [
      mealId,
      item.kind === "food" ? item.id : null,
      item.kind === "recipe" ? item.id : null,
      item.kind === "custom" ? item.name.trim() : null,
      item.kind === "custom" ? null : item.grams,
    ],
  );
}

export async function updateItem(id: number, values: Pick<DietItem, "grams" | "display_qty">): Promise<void> {
  const db = await getDb();
  await db.execute("UPDATE diet_meal_items SET grams = $1, display_qty = $2 WHERE id = $3", [
    values.grams,
    values.display_qty?.trim() || null,
    id,
  ]);
}

export async function deleteItem(id: number): Promise<void> {
  const db = await getDb();
  await db.execute("DELETE FROM diet_meal_items WHERE id = $1", [id]);
}
