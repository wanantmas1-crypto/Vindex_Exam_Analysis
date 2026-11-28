import { z } from "zod";

export const learnerImportRowSchema = z.object({
  admissionNo: z.string().min(1, "Admission number is required"),
  firstName: z.string().min(1, "First name is required"),
  surname: z.string().optional().default(""),
  lastName: z.string().optional().default(""),
  gender: z.enum(["M", "F"]).nullable().optional(),
});

export const guardianImportRowSchema = z.object({
  name: z.string().min(1, "Name is required"),
  phone: z.string().min(7, "Phone is required"),
  email: z.string().email("Invalid email").optional().or(z.literal("")),
});

export const classSchema = z.object({
  grade: z.coerce.number().int().min(1).max(12),
  stream: z.string().min(1).max(20),
  academicYearId: z.coerce.number().int().positive(),
});

export const areaSchema = z.object({
  name: z.string().min(1).max(120),
  code: z.string().min(1).max(30),
  kind: z.enum(["core", "optional", "co_curricular"]).default("core"),
});

export const examSchema = z.object({
  name: z.string().min(1).max(160),
  kind: z.enum(["opener", "cat", "midterm", "endterm", "project", "practical"]),
  termId: z.coerce.number().int().positive(),
});

export const classImportRowSchema = z.object({
  year: z.coerce.number().int().min(2000).max(2100),
  grade: z.coerce.number().int().min(1).max(12),
  stream: z.string().min(1).max(20),
});

export const areaImportRowSchema = z.object({
  code: z.string().min(1).max(30),
  name: z.string().min(1).max(120),
});

export const enrolmentImportRowSchema = z.object({
  admissionNo: z.string().min(1, "Admission number is required"),
  year: z.coerce.number().int().min(2000).max(2100),
  grade: z.coerce.number().int().min(1).max(12),
  stream: z.string().min(1).max(20),
});
