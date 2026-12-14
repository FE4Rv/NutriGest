import { pdf } from "@react-pdf/renderer";
import { save } from "@tauri-apps/plugin-dialog";
import DietPdf, { DietPdfData } from "./DietPdf";
import { DietItem, getDiet, listItems, listMeals } from "../diets";
import { buildWeekRows } from "../dietTable";
import { listFoods } from "../foods";
import { listRecipes } from "../recipes";
import { fullName, getPatient } from "../patients";
import { getSettings } from "../settings";
import { safeFileName, saveFile } from "../files";

export async function exportDietPdf(dietId: number): Promise<boolean> {
  const diet = await getDiet(dietId);
  if (!diet) throw new Error("La dieta no existe");
  const patient = await getPatient(diet.patient_id);
  if (!patient) throw new Error("El paciente no existe");

  const patientName = fullName(patient);
  const path = await save({
    defaultPath: `Dieta ${safeFileName(patientName)}.pdf`,
    filters: [{ name: "PDF", extensions: ["pdf"] }],
  });
  if (!path) return false;

  const [settings, meals, items, foods, recipes] = await Promise.all([
    getSettings(),
    listMeals(dietId),
    listItems(dietId),
    listFoods(),
    listRecipes(),
  ]);
  const foodNames = new Map(foods.map((f) => [f.id, f.name]));
  const recipeNames = new Map(recipes.map((r) => [r.id, r.name]));
  const itemName = (i: DietItem) =>
    i.food_id !== null
      ? (foodNames.get(i.food_id) ?? "")
      : i.recipe_id !== null
        ? (recipeNames.get(i.recipe_id) ?? "")
        : (i.custom_name ?? "");

  const data: DietPdfData = {
    nutritionistName: settings.nutritionist_name,
    nutritionistPhone: settings.nutritionist_phone,
    logoDataUrl: settings.logo_data_url,
    patientName,
    rows: buildWeekRows(meals, items).map((row) => ({
      meal: row.meal,
      cells: row.cells.map((cell) =>
        cell === null ? null : cell.map((i) => ({ name: itemName(i), qty: i.display_qty?.trim() || null })),
      ),
    })),
    notes: diet.notes?.trim() || null,
  };

  const blob = await pdf(<DietPdf data={data} />).toBlob();
  await saveFile(path, new Uint8Array(await blob.arrayBuffer()), true);
  return true;
}
