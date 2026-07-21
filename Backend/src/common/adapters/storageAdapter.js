import fs from "node:fs/promises";
import path from "node:path";
import { env } from "../config/env.js";

const ensureStorageDir = async () => {
  await fs.mkdir(env.LOCAL_STORAGE_DIR, { recursive: true });
};

const writeLocalFile = async (relativePath, content) => {
  await ensureStorageDir();
  const fullPath = path.join(env.LOCAL_STORAGE_DIR, relativePath);
  await fs.mkdir(path.dirname(fullPath), { recursive: true });
  await fs.writeFile(fullPath, content);
  return fullPath;
};

const uploadJson = async (relativePath, payload) => {
  const content = JSON.stringify(payload, null, 2);
  return writeLocalFile(relativePath, content);
};

const uploadText = async (relativePath, text) => writeLocalFile(relativePath, text);

export { uploadJson, uploadText };
