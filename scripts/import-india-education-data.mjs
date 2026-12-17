import fs from "node:fs";
import path from "node:path";

/**
 * YUVA BHARATH — Repeatable India Location & Institution Data Importer
 * Supports CSV and JSON files from LGD, AICTE, AISHE, and UGC.
 * Usage:
 *   node scripts/import-india-education-data.mjs --input data/india/aicte_institutions.csv --source AICTE --year 2025-26
 */
function parseCsvLine(line) {
  const result = [];
  let current = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      inQuotes = !inQuotes;
    } else if (ch === "," && !inQuotes) {
      result.push(current.trim());
      current = "";
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

function loadRecords(filePath) {
  const raw = fs.readFileSync(filePath, "utf8");
  if (filePath.toLowerCase().endsWith(".json")) {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  }
  const lines = raw.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length < 2) return [];
  const headers = parseCsvLine(lines[0]).map((h) => h.toLowerCase().replace(/\s+/g, "_"));
  return lines.slice(1).map((line) => {
    const values = parseCsvLine(line);
    const obj = {};
    headers.forEach((h, idx) => {
      obj[h] = values[idx] ?? "";
    });
    return obj;
  });
}

function main() {
  const args = process.argv.slice(2);
  const inputIdx = args.indexOf("--input");
  if (inputIdx === -1 || !args[inputIdx + 1]) {
    console.error("Usage: node scripts/import-india-education-data.mjs --input <file.csv|json> [--source AICTE|AISHE|UGC] [--year 2025-26]");
    process.exit(1);
  }
  const inputPath = path.resolve(args[inputIdx + 1]);
  const sourceIdx = args.indexOf("--source");
  const source = sourceIdx !== -1 ? args[sourceIdx + 1] : "OFFICIAL_DIRECTORY";
  const yearIdx = args.indexOf("--year");
  const academicYear = yearIdx !== -1 ? args[yearIdx + 1] : "2025-26";

  if (!fs.existsSync(inputPath)) {
    console.error(`Input file not found: ${inputPath}`);
    process.exit(1);
  }

  const rawRecords = loadRecords(inputPath);
  const deduped = new Map();

  for (const r of rawRecords) {
    const id = String(r.official_identifier || r.aishe_code || r.aicte_id || r.id || "").trim();
    const name = String(r.name || r.institution_name || "").trim();
    const stateCode = String(r.state_code || "").trim().toUpperCase();
    const districtName = String(r.district_name || r.district || "").trim();
    if (!id || !name || !stateCode || !districtName) continue;

    if (!deduped.has(id)) {
      deduped.set(id, {
        official_identifier: id,
        name,
        acronym: r.acronym ? String(r.acronym).trim() : null,
        institution_type: r.institution_type || "other",
        university_affiliation: r.university_affiliation || null,
        state_code: stateCode,
        district_name: districtName,
        city: r.city || null,
        source,
        academic_year: academicYear
      });
    }
  }

  console.log(`Parsed ${rawRecords.length} rows -> ${deduped.size} deduplicated institutions (source=${source}, year=${academicYear}).`);
}

main();
