import { z } from "zod";

const campusIdParamSchema = z.object({
  id: z.string().min(1),
});

const approvalIdParamSchema = z.object({
  id: z.string().min(1),
});

const createCampusSchema = z.object({
  id: z.string().optional(),
  name: z.string().min(1),
  city: z.string().min(1),
  principal: z.string().optional(),
  coordinators: z.record(z.string()).optional(),
  curriculum: z.array(z.string()).default([]),
  teachers: z.coerce.number().int().min(0).optional(),
  students: z.coerce.number().int().min(0).optional(),
  status: z.enum(["ACTIVE", "INACTIVE", "SETUP"]).optional(),
  classesCreated: z.coerce.number().int().min(0).optional(),
});

// UPDATED: Now supports Teacher, Coordinator, and Principal
const createTeacherAllocationSchema = z.object({
  id: z.string().optional(), // Frontend id bhejta hai
  name: z.string().min(1, "Name is required"),
  email: z.string().email("Invalid email format").optional().or(z.literal("")),
  phone: z.string().optional().or(z.literal("")),
  role: z.string().optional(),
  campus: z.string().min(1, "Campus is required"),
  
  // Principal aur Coordinator ke liye ye sab empty ("") aa sakte hain, isliye optional hain
  instrument: z.string().optional().or(z.literal("")),
  level: z.string().optional().or(z.literal("")),
  specialization: z.string().optional().or(z.literal("")),
  
  classes: z.array(z.string()).optional().default([]),
  status: z.string().optional(),
  join_date: z.string().optional().or(z.literal("")),
});

const rejectApprovalSchema = z.object({
  reason: z.string().optional(),
});

export {
  approvalIdParamSchema,
  campusIdParamSchema,
  createCampusSchema,
  createTeacherAllocationSchema,
  rejectApprovalSchema,
};