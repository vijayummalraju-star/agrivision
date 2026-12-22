/**
 * Measures plant analysis against photos labelled by an expert. Calls the real
 * AI provider, so it costs money. Nothing is stored in Supabase.
 *
 *   AI_PROVIDER=gemini GEMINI_API_KEY=... \
 *   npx deno@2 run --allow-env --allow-read --allow-net \
 *     --config supabase/functions/tests/deno.json \
 *     supabase/functions/eval/evaluate-scans.ts path/to/photos
 *
 * The folder holds the photos and labels.csv, without commas inside a value:
 *   file,plant,status,issue
 *   leaf1.jpg,tomato,possible_issue,early blight
 *   leaf2.jpg,rice,healthy,
 * `issue` may list accepted names separated by "|".
 */
import { analyzePlantImage } from "../_shared/aiProvider.ts";
import { describeError } from "../_shared/errors.ts";
import { sniffImageMime } from "../_shared/image.ts";
import { languageDirective, PLANT_ANALYSIS_SYSTEM_INSTRUCTION } from "../_shared/promptInjection.ts";

const folder = Deno.args[0];
if (!folder) {
  console.error("Give the folder that holds labels.csv and the photos.");
  Deno.exit(1);
}

const rows = (await Deno.readTextFile(`${folder}/labels.csv`))
  .split(/\r?\n/).slice(1).filter((line) => line.trim())
  .map((line) => line.split(",").map((cell) => cell.trim()));

const score = { plant: [0, 0], status: [0, 0], issue: [0, 0] };
let failed = 0;
const mark = (key: keyof typeof score, correct: boolean) => {
  score[key][1]++;
  if (correct) score[key][0]++;
  return correct ? "ok" : "WRONG";
};

for (const [file, plant, status, issue] of rows) {
  try {
    const imageBytes = await Deno.readFile(`${folder}/${file}`);
    const mimeType = sniffImageMime(imageBytes);
    if (!mimeType) throw new Error("not a JPEG, PNG or WebP photo");
    const { result } = await analyzePlantImage({
      imageBytes,
      mimeType,
      systemInstruction: PLANT_ANALYSIS_SYSTEM_INSTRUCTION + languageDirective("en", true),
    });
    const names = result.issues.map((item) => item.name.toLowerCase());
    const notes: string[] = [];
    if (plant) {
      notes.push(`plant ${mark("plant", (result.plantName ?? "").toLowerCase().includes(plant.toLowerCase()))}`);
    }
    if (status) notes.push(`status ${mark("status", result.assessmentStatus === status)}`);
    if (issue) {
      const accepted = issue.toLowerCase().split("|").map((name) => name.trim());
      notes.push(`issue ${mark("issue", accepted.some((want) => names.some((name) => name.includes(want))))}`);
    }
    console.log(`${file}: ${notes.join(", ")} | ${result.plantName} | ${names.join("; ") || "no issues"}`);
  } catch (err) {
    failed++;
    console.log(`${file}: FAILED ${describeError(err)}`);
  }
}

console.log("\nCorrect answers");
for (const [key, [correct, total]] of Object.entries(score)) console.log(`  ${key}: ${correct} of ${total}`);
console.log(`  not analysed: ${failed} of ${rows.length}`);
