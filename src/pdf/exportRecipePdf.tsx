import { pdf } from "@react-pdf/renderer";
import { save } from "@tauri-apps/plugin-dialog";
import RecipePdf, { RecipePdfData } from "./RecipePdf";
import { listFoods } from "../foods";
import { listIngredients } from "../recipes";
import { getSettings } from "../settings";
import { formatDecimal } from "../numbers";
import { safeFileName, saveFile } from "../files";

export function splitSteps(text: string): string[] {
  return text
    .split(/\r?\n/)
    .map((line) => line.trim().replace(/^(\d+\s*[.)-]|[-•*])\s*/, ""))
    .filter((line) => line !== "");
}

export async function exportRecipePdf(recipe: { id: number; name: string; instructions: string | null }): Promise<boolean> {
  const path = await save({
    defaultPath: `Receta ${safeFileName(recipe.name) || "sin nombre"}.pdf`,
    filters: [{ name: "PDF", extensions: ["pdf"] }],
  });
  if (!path) return false;

  const [settings, ingredients, foods] = await Promise.all([getSettings(), listIngredients(recipe.id), listFoods()]);
  const foodNames = new Map(foods.map((f) => [f.id, f.name]));

  const data: RecipePdfData = {
    nutritionistName: settings.nutritionist_name,
    nutritionistPhone: settings.nutritionist_phone,
    logoDataUrl: settings.logo_data_url,
    name: recipe.name,
    ingredients: ingredients.map((i) => ({
      name: foodNames.get(i.food_id) ?? "",
      qty: `${formatDecimal(i.grams, 0)} g`,
    })),
    steps: splitSteps(recipe.instructions ?? ""),
  };

  const blob = await pdf(<RecipePdf data={data} />).toBlob();
  await saveFile(path, new Uint8Array(await blob.arrayBuffer()), true);
  return true;
}
