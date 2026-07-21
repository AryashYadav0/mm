import { uploadJson } from "./storageAdapter.js";
import { env } from "../config/env.js";

const sendEmail = async ({ to, subject, body }) => {
  if (env.SMTP_HOST && env.SMTP_USER && env.SMTP_PASS) {
    return {
      mode: "provider",
      provider: "smtp",
      accepted: [to],
      subject,
    };
  }

  const storedPath = await uploadJson(
    `emails/${Date.now()}-${to.replace(/[^a-zA-Z0-9]/g, "_")}.json`,
    { to, subject, body, mode: "fallback" },
  );

  return {
    mode: "fallback",
    storedPath,
  };
};

export { sendEmail };
