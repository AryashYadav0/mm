import { z } from "zod";

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

const refreshSchema = z.object({
  refreshToken: z.string().optional(),
});

const logoutSchema = z.object({
  refreshToken: z.string().optional(),
});

export { loginSchema, logoutSchema, refreshSchema };
