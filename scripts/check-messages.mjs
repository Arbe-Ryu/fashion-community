#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const messagesDir = path.resolve(__dirname, "../messages");

function getLeafKeys(obj, prefix = "") {
  let keys = [];
  for (const [k, v] of Object.entries(obj)) {
    const full = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === "object" && !Array.isArray(v)) {
      keys = keys.concat(getLeafKeys(v, full));
    } else {
      keys.push(full);
    }
  }
  return keys;
}

function run() {
  if (!fs.existsSync(messagesDir)) {
    console.error(`Error: Messages directory not found at ${messagesDir}`);
    process.exit(1);
  }

  const files = fs.readdirSync(messagesDir).filter((f) => f.endsWith(".json"));
  if (files.length === 0) {
    console.error("Error: No message JSON files found in messages/");
    process.exit(1);
  }

  console.log(`Checking i18n messages across ${files.length} locales: ${files.map((f) => f.replace(".json", "")).join(", ")}`);

  const localeMaps = new Map();
  let hasParseErrors = false;

  for (const file of files) {
    const locale = path.basename(file, ".json");
    const filePath = path.join(messagesDir, file);
    try {
      const raw = fs.readFileSync(filePath, "utf-8");
      const parsed = JSON.parse(raw);
      const keys = getLeafKeys(parsed);
      localeMaps.set(locale, { keys: new Set(keys), count: keys.length });
    } catch (err) {
      console.error(`✖ Failed to parse ${file}:`, err.message);
      hasParseErrors = true;
    }
  }

  if (hasParseErrors) {
    process.exit(1);
  }

  // Compare every locale against all other locales
  let hasMissing = false;
  const locales = Array.from(localeMaps.keys());

  for (const baseLocale of locales) {
    const baseSet = localeMaps.get(baseLocale).keys;
    for (const targetLocale of locales) {
      if (baseLocale === targetLocale) continue;
      const targetSet = localeMaps.get(targetLocale).keys;
      const missing = [];
      for (const k of baseSet) {
        if (!targetSet.has(k)) {
          missing.push(k);
        }
      }
      if (missing.length > 0) {
        hasMissing = true;
        console.error(`\n✖ [${targetLocale}.json] is missing ${missing.length} keys defined in [${baseLocale}.json]:`);
        for (const m of missing.slice(0, 20)) {
          console.error(`   - ${m}`);
        }
        if (missing.length > 20) {
          console.error(`   ... and ${missing.length - 20} more`);
        }
      }
    }
  }

  if (hasMissing) {
    console.error("\n✖ i18n key parity check failed: Some keys are missing across locales.");
    process.exit(1);
  }

  const anyCount = localeMaps.get(locales[0]).count;
  console.log(`✓ Success: All ${locales.length} locales have identical ${anyCount} keys. (0 missing)`);
}

run();
