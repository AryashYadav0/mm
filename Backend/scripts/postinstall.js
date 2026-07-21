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

const prismaCli = path.join(
  backendRoot,
  "node_modules",
  "prisma",
  "build",
  "index.js",
);

if (!existsSync(prismaCli)) {
  console.warn("Prisma CLI is not installed yet. Skipping Prisma Client generation.");
  process.exit(0);
}

const enginesDir = path.join(backendRoot, "node_modules", "@prisma", "engines");
const schemaEngine = findFile(enginesDir, (name) => name.startsWith("schema-engine"));
const env = { ...process.env };

if (schemaEngine) {
  env.PRISMA_SCHEMA_ENGINE_BINARY = schemaEngine;
}

const result = spawnSync(
  process.execPath,
  [prismaCli, "generate", "--schema=prisma/schema.prisma"],
  {
    cwd: backendRoot,
    env,
    stdio: "inherit",
  },
);

if (result.status === 0) {
  process.exit(0);
}

if (result.error) {
  console.warn(result.error.message);
}

console.warn(
  "Prisma Client generation was skipped during postinstall. If the schema changed, stop any running backend process and run `npm run prisma:generate`.",
);
process.exit(0);
