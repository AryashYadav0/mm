import { uploadText } from "./storageAdapter.js";

const generatePdf = async ({ filenamePrefix, title, payload }) => {
  const content = [
    `# ${title}`,
    "",
    "Generated using local fallback renderer.",
    "",
    "```json",
    JSON.stringify(payload, null, 2),
    "```",
    "",
  ].join("\n");

  const storedPath = await uploadText(`pdf/${Date.now()}-${filenamePrefix}.md`, content);

  return {
    mode: "fallback",
    storedPath,
    contentType: "text/markdown",
  };
};

export { generatePdf };
