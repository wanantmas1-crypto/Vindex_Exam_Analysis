import { ZodError } from "zod";

export type FieldErrors = Record<string, string | undefined>;

export type ActionState<T = undefined> = {
  ok: boolean;
  error?: string;
  code?: string;
  fieldErrors?: FieldErrors;
  data?: T;
};

export function ok<T>(data?: T): ActionState<T> {
  return { ok: true, data };
}

export function fail(error: string, code: string = "VALIDATION_ERROR", fieldErrors?: FieldErrors): ActionState<never> {
  return { ok: false, error, code, fieldErrors };
}

export function zodFieldErrors(err: ZodError): FieldErrors {
  const flat = err.flatten().fieldErrors;
  const out: FieldErrors = {};
  for (const [k, v] of Object.entries(flat)) out[k] = Array.isArray(v) ? v[0] : undefined;
  return out;
}
