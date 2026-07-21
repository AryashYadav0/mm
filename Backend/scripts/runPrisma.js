import { existsSync, readdirSync, statSync } from "fs";
import path from "path";
import { spawnSync } from "child_process";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const backendRoot = path.resolve(__dirname, "..");

const findFile = (directory, matcher) => {
  if (!existsSync(directory)) return null;

  const entries = readdirSync(directory);

  for (const entry of entries) {
    const fullPath = path.join(directory, entry);
    const stats = statSync(fullPath);

    if (stats.isFile() && matcher(entry)) {
      return fullPath;
    }
  }

  for (const entry of entries) {
    const fullPath = path.join(directory, entry);
    const stats = statSync(fullPath);

    if (stats.isDirectory()) {
      const found = findFile(fullPath, matcher);
      if (found) return found;
    }
  }

  return null;
};

const enginesDir = path.join(backendRoot, "node_modules", "@prisma", "engines");
const schemaEngine = findFile(
  enginesDir,
  (name) => name.startsWith("schema-engine"),
);

const prismaCli = path.join(
  backendRoot,
  "node_modules",
  "prisma",
  "build",
  "index.js",
);

if (!existsSync(prismaCli)) {
  console.error("Prisma CLI is not installed. Run `npm install` inside Backend first.");
  process.exit(1);
}

const env = { ...process.env };
if (schemaEngine) {
  env.PRISMA_SCHEMA_ENGINE_BINARY = schemaEngine;
}

const result = spawnSync(process.execPath, [prismaCli, ...process.argv.slice(2)], {
  cwd: backendRoot,
  env,
  stdio: "inherit",
});

if (result.error) {
  console.error(result.error.message);
  process.exit(1);
}

process.exit(result.status ?? 1);
