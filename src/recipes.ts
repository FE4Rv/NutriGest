import { getDb } from "./db";

export type Recipe = {
  id: number;
  name: string;
  instructions: string | null;
};

export type RecipeSummary = Recipe & { total_grams: number; ingredient_count: number };

export type RecipeIngredient = {
  recipe_id: number;
  food_id: number;
  grams: number;
};

export async function listRecipes(): Promise<RecipeSummary[]> {
  const db = await getDb();
  return db.select<RecipeSummary[]>(
    `SELECT r.id, r.name, r.instructions,
            COALESCE(SUM(ri.grams), 0) AS total_grams,
            COUNT(ri.food_id) AS ingredient_count
       FROM recipes r
       LEFT JOIN recipe_ingredients ri ON ri.recipe_id = r.id
      GROUP BY r.id
      ORDER BY r.name COLLATE NOCASE`,
  );
}

export async function listAllIngredients(): Promise<RecipeIngredient[]> {
  const db = await getDb();
  return db.select<RecipeIngredient[]>("SELECT recipe_id, food_id, grams FROM recipe_ingredients ORDER BY rowid");
}

export async function listIngredients(recipeId: number): Promise<RecipeIngredient[]> {
  const db = await getDb();
  return db.select<RecipeIngredient[]>(
    "SELECT recipe_id, food_id, grams FROM recipe_ingredients WHERE recipe_id = $1 ORDER BY rowid",
    [recipeId],
  );
}

export async function createRecipe(name: string): Promise<number> {
  const db = await getDb();
  const result = await db.execute("INSERT INTO recipes (name) VALUES ($1)", [name.trim()]);
  return Number(result.lastInsertId);
}

export async function updateRecipe(id: number, name: string, instructions: string): Promise<void> {
  const db = await getDb();
  await db.execute("UPDATE recipes SET name = $1, instructions = $2 WHERE id = $3", [
    name.trim(),
    instructions.trim() === "" ? null : instructions.trim(),
    id,
  ]);
}

export async function deleteRecipe(id: number): Promise<void> {
  const db = await getDb();
  await db.execute("DELETE FROM recipes WHERE id = $1", [id]);
}

export async function countRecipeUsage(id: number): Promise<number> {
  const db = await getDb();
  const rows = await db.select<{ n: number }[]>("SELECT COUNT(*) AS n FROM diet_meal_items WHERE recipe_id = $1", [id]);
  return rows[0]?.n ?? 0;
}

export async function setIngredient(recipeId: number, foodId: number, grams: number): Promise<void> {
  const db = await getDb();
  await db.execute(
    `INSERT INTO recipe_ingredients (recipe_id, food_id, grams) VALUES ($1, $2, $3)
     ON CONFLICT(recipe_id, food_id) DO UPDATE SET grams = excluded.grams`,
    [recipeId, foodId, grams],
  );
}

export async function removeIngredient(recipeId: number, foodId: number): Promise<void> {
  const db = await getDb();
  await db.execute("DELETE FROM recipe_ingredients WHERE recipe_id = $1 AND food_id = $2", [recipeId, foodId]);
}
