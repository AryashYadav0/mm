import { prisma } from "../lib/prisma.js";

const getSnapshot = async (key) => {
  const record = await prisma.snapshot.findUnique({ where: { key } });
  return record?.value ?? null;
};

const setSnapshot = async (key, value) =>
  prisma.snapshot.upsert({
    where: { key },
    update: { value },
    create: { key, value },
  });

export { getSnapshot, setSnapshot };
