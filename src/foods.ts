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

export async function listFoods(): Promise<Food[]> {
  const db = await getDb();
  return db.select<Food[]>(
    `SELECT f.id, f.name, f.food_group_id, g.name AS group_name,
            f.kcal, f.protein_g, f.fat_g, f.carbs_g, f.fiber_g, f.source
       FROM foods f
       LEFT JOIN food_groups g ON g.id = f.food_group_id
      ORDER BY f.name`,
  );
}

export async function listFoodGroups(): Promise<FoodGroup[]> {
  const db = await getDb();
  return db.select<FoodGroup[]>("SELECT id, name FROM food_groups ORDER BY id");
}
