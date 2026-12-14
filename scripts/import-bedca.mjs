import { mkdir, readFile, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const CACHE_DIR = join(ROOT, "scripts", ".bedca-cache");
const OUTPUT = join(ROOT, "src-tauri", "migrations", "002_bedca.sql");
const ENDPOINT = "https://www.bedca.net/bdpub/procquery.php";
const DELAY_MS = 600;
const OFFLINE = process.argv.includes("--offline");
const KJ_PER_KCAL = 4.184;

const COMPONENTS = {
  energyKj: "409",
  protein: "416",
  fat: "410",
  carbs: "53",
  fiber: "307",
  alcohol: "404",
};

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function fixEncoding(s) {
  if (!/[ÃÂ]/.test(s)) return s;
  const fixed = Buffer.from(s, "latin1").toString("utf8");
  return fixed.includes("�") ? s : fixed;
}

function decodeEntities(s) {
  return s
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/&amp;/g, "&");
}

function tag(xml, name) {
  const m = xml.match(new RegExp(`<${name}>([\\s\\S]*?)</${name}>`));
  return m ? fixEncoding(decodeEntities(m[1])).trim() : "";
}

function blocks(xml, name) {
  return [...xml.matchAll(new RegExp(`<${name}>([\\s\\S]*?)</${name}>`, "g"))].map((m) => m[1]);
}

async function query(body, attempt = 1) {
  try {
    const res = await fetch(ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "text/xml", "User-Agent": "NutriGest-importer" },
      body: `<?xml version="1.0" encoding="utf-8"?>${body}`,
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.text();
  } catch (e) {
    if (attempt >= 4) throw e;
    await sleep(2000 * attempt);
    return query(body, attempt + 1);
  }
}

const isComplete = (xml) => xml.trimEnd().endsWith("</foodresponse>");

async function cached(key, body) {
  const file = join(CACHE_DIR, `${key}.xml`);
  if (existsSync(file)) {
    const xml = await readFile(file, "utf8");
    if (isComplete(xml)) return { xml, fromCache: true };
  }
  if (OFFLINE) return { xml: null, fromCache: true };
  const xml = await query(body);
  await writeFile(file, xml, "utf8");
  return { xml, fromCache: false };
}

const groupsQuery =
  '<foodquery><type level="1"/><selection><atribute name="fg_id"/><atribute name="fg_ori_name"/></selection>' +
  '<order ordtype="ASC"><atribute3 name="fg_id"/></order></foodquery>';

const foodsInGroupQuery = (groupId) =>
  '<foodquery><type level="1"/><selection><atribute name="f_id"/><atribute name="f_ori_name"/></selection>' +
  `<condition><cond1><atribute1 name="foodgroup_id"/></cond1><relation type="EQUAL"/><cond3>${groupId}</cond3></condition>` +
  '<order ordtype="ASC"><atribute3 name="f_ori_name"/></order></foodquery>';

const foodDetailQuery = (foodId) =>
  '<foodquery><type level="2"/><selection><atribute name="f_id"/><atribute name="f_ori_name"/>' +
  '<atribute name="c_id"/><atribute name="best_location"/><atribute name="v_unit"/></selection>' +
  `<condition><cond1><atribute1 name="f_id"/></cond1><relation type="EQUAL"/><cond3>${foodId}</cond3></condition></foodquery>`;

function parseNumber(s) {
  if (s === "" || s == null) return null;
  const n = Number(String(s).replace(",", "."));
  return Number.isFinite(n) ? n : null;
}

function parseNutrients(xml) {
  const values = {};
  for (const v of blocks(xml, "foodvalue")) {
    values[tag(v, "c_id")] = { value: parseNumber(tag(v, "best_location")), unit: tag(v, "v_unit") };
  }
  return values;
}

function round(n, decimals = 2) {
  const f = 10 ** decimals;
  return Math.round(n * f) / f;
}

const sql = (s) => `'${String(s).replace(/'/g, "''")}'`;

async function main() {
  await mkdir(CACHE_DIR, { recursive: true });

  const { xml: groupsXml } = await cached("groups", groupsQuery);
  if (!groupsXml) throw new Error("No cached group list. Run without --offline first.");
  const groups = blocks(groupsXml, "food").map((b) => ({ id: Number(tag(b, "fg_id")), name: tag(b, "fg_ori_name") }));
  console.log(`Groups: ${groups.length}`);

  const foodList = [];
  for (const g of groups) {
    const { xml, fromCache } = await cached(`group-${g.id}`, foodsInGroupQuery(g.id));
    if (!xml) continue;
    for (const b of blocks(xml, "food")) {
      foodList.push({ bedcaId: tag(b, "f_id"), name: tag(b, "f_ori_name"), groupId: g.id });
    }
    if (!fromCache) await sleep(DELAY_MS);
  }
  console.log(`Foods listed: ${foodList.length}`);

  const stats = {
    notDownloaded: 0,
    missingEnergy: 0,
    energyFromMacros: 0,
    missingMacro: 0,
    skippedEmpty: 0,
    duplicatesMerged: 0,
  };
  const foods = [];
  let done = 0;

  for (const f of foodList) {
    const { xml, fromCache } = await cached(`food-${f.bedcaId}`, foodDetailQuery(f.bedcaId));
    if (!fromCache) await sleep(DELAY_MS);
    done++;
    if (done % 100 === 0 || done === foodList.length) console.log(`  ${done}/${foodList.length}`);
    if (!xml) {
      stats.notDownloaded++;
      continue;
    }

    const n = parseNutrients(xml);
    const get = (key) => n[COMPONENTS[key]]?.value ?? null;

    const protein = get("protein");
    const fat = get("fat");
    const carbs = get("carbs");
    const fiber = get("fiber");
    const alcohol = get("alcohol");
    let energyKj = get("energyKj");
    const energyUnit = n[COMPONENTS.energyKj]?.unit;

    if ([protein, fat, carbs, energyKj].every((v) => v === null)) {
      stats.skippedEmpty++;
      continue;
    }
    if ([protein, fat, carbs, fiber].some((v) => v === null)) stats.missingMacro++;

    let kcal;
    if (energyKj !== null) {
      kcal = energyUnit && energyUnit.toLowerCase() === "kcal" ? energyKj : energyKj / KJ_PER_KCAL;
    } else {
      stats.missingEnergy++;
      stats.energyFromMacros++;
      kcal = 4 * (protein ?? 0) + 9 * (fat ?? 0) + 4 * (carbs ?? 0) + 2 * (fiber ?? 0) + 7 * (alcohol ?? 0);
    }

    foods.push({
      name: f.name,
      groupId: f.groupId,
      kcal: round(kcal, 1),
      protein: round(protein ?? 0),
      fat: round(fat ?? 0),
      carbs: round(carbs ?? 0),
      fiber: round(fiber ?? 0),
    });
  }

  const seen = new Set();
  const unique = [];
  for (const f of foods) {
    const key = [f.name.toLowerCase(), f.groupId, f.kcal, f.protein, f.fat, f.carbs, f.fiber].join("|");
    if (seen.has(key)) {
      stats.duplicatesMerged++;
      continue;
    }
    seen.add(key);
    unique.push(f);
  }
  unique.sort((a, b) => a.name.localeCompare(b.name, "es"));

  const nameCounts = unique.reduce((m, f) => m.set(f.name.toLowerCase(), (m.get(f.name.toLowerCase()) ?? 0) + 1), new Map());
  const repeatedNames = [...nameCounts.values()].filter((c) => c > 1).length;

  const lines = [
    "-- Source: AESAN/BEDCA Base de Datos Española de Composición de Alimentos v1.0 (2010)",
    "-- Generated by scripts/import-bedca.mjs. Values per 100 g of edible portion.",
    "",
    "INSERT INTO food_groups (id, name) VALUES",
    groups.map((g) => `    (${g.id}, ${sql(g.name)})`).join(",\n") + ";",
    "",
  ];

  const CHUNK = 200;
  for (let i = 0; i < unique.length; i += CHUNK) {
    lines.push("INSERT INTO foods (name, food_group_id, kcal, protein_g, fat_g, carbs_g, fiber_g, source) VALUES");
    lines.push(
      unique
        .slice(i, i + CHUNK)
        .map((f) => `    (${sql(f.name)}, ${f.groupId}, ${f.kcal}, ${f.protein}, ${f.fat}, ${f.carbs}, ${f.fiber}, 'bedca')`)
        .join(",\n") + ";"
    );
    lines.push("");
  }

  await writeFile(OUTPUT, lines.join("\n"), "utf8");

  console.log(`\nWritten ${unique.length} foods to ${OUTPUT}`);
  if (OFFLINE) console.log(`Not downloaded yet (skipped): ${stats.notDownloaded}`);
  console.log(`Skipped (no nutrient data): ${stats.skippedEmpty}`);
  console.log(`Exact duplicates merged: ${stats.duplicatesMerged}`);
  console.log(`Names still repeated (different values): ${repeatedNames}`);
  console.log(`Energy missing, computed from macros: ${stats.energyFromMacros}`);
  console.log(`Foods with some macro missing (stored as 0): ${stats.missingMacro}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
