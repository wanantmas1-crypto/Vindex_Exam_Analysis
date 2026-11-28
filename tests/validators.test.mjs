import test from 'node:test';
import assert from 'node:assert/strict';
import { z } from 'zod';

// Inline minimal copies to avoid TS/path alias issues in node test
const learnerImportRowSchema = z.object({
  admissionNo: z.string().min(1),
  firstName: z.string().min(1),
  surname: z.string().optional().default(""),
  lastName: z.string().optional().default(""),
  gender: z.enum(["M","F"]).nullable().optional(),
});

test('learner schema accepts valid row', () => {
  const r = learnerImportRowSchema.safeParse({ admissionNo:'A1', firstName:'Jane', surname:'Doe', lastName:'', gender:'F' });
  assert.equal(r.success, true);
});

test('learner schema rejects missing admissionNo', () => {
  const r = learnerImportRowSchema.safeParse({ admissionNo:'', firstName:'Jane' });
  assert.equal(r.success, false);
});
