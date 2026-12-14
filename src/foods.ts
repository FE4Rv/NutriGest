import { getDb } from "./db";

export type Food = {
  id: number;
  name: string;
  food_group_id: number | null;
  group_name: string | null;
  kcal: number;
  protein_g: number;
  fat_g: number;
  carbs_g: number;
  fiber_g: number;
  source: "bedca" | "custom";
};

export type FoodGroup = { id: number; name: string };

export type FoodInput = {
  name: string;
  food_group_id: number | null;
  kcal: number;
  protein_g: number;
  fat_g: number;
  carbs_g: number;
  fiber_g: number;
};

export async function listFoods(): Promise<Food[]> {
  const db = await getDb();
  return db.select<Food[]>(
    `SELECT f.id, f.name, f.food_group_id, g.name AS group_name,
            f.kcal, f.protein_g, f.fat_g, f.carbs_g, f.fiber_g, f.source
       FROM foods f
       LEFT JOIN food_groups g ON g.id = f.food_group_id
      ORDER BY f.name COLLATE NOCASE`,
  );
}

export async function listFoodGroups(): Promise<FoodGroup[]> {
  const db = await getDb();
  return db.select<FoodGroup[]>("SELECT id, name FROM food_groups ORDER BY id");
}

const foodParams = (f: FoodInput) => [f.name.trim(), f.food_group_id, f.kcal, f.protein_g, f.fat_g, f.carbs_g, f.fiber_g];

export async function createFood(input: FoodInput): Promise<number> {
  const db = await getDb();
  const result = await db.execute(
    `INSERT INTO foods (name, food_group_id, kcal, protein_g, fat_g, carbs_g, fiber_g, source)
     VALUES ($1, $2, $3, $4, $5, $6, $7, 'custom')`,
    foodParams(input),
  );
  return Number(result.lastInsertId);
}

export async function updateFood(id: number, input: FoodInput): Promise<void> {
  const db = await getDb();
  await db.execute(
    `UPDATE foods
        SET name = $1, food_group_id = $2, kcal = $3, protein_g = $4, fat_g = $5, carbs_g = $6, fiber_g = $7
      WHERE id = $8 AND source = 'custom'`,
    [...foodParams(input), id],
  );
}

export async function countFoodUsage(id: number): Promise<{ recipes: number; diets: number }> {
  const db = await getDb();
  const rows = await db.select<{ recipes: number; diets: number }[]>(
    `SELECT (SELECT COUNT(*) FROM recipe_ingredients WHERE food_id = $1) AS recipes,
            (SELECT COUNT(*) FROM diet_meal_items WHERE food_id = $1) AS diets`,
    [id],
  );
  return rows[0] ?? { recipes: 0, diets: 0 };
}

export async function deleteFood(id: number): Promise<void> {
  const db = await getDb();
  await db.execute("DELETE FROM foods WHERE id = $1 AND source = 'custom'", [id]);
}

export const estimateKcal = (protein: number, fat: number, carbs: number, fiber: number) =>
  4 * protein + 9 * fat + 4 * carbs + 2 * fiber;
