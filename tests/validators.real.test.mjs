import test from 'node:test';
import assert from 'node:assert/strict';

test('real validators module exports schemas', async () => {
  const mod = await import('../src/lib/validators.ts');
  assert.ok(mod.learnerImportRowSchema);
  assert.ok(mod.guardianImportRowSchema);
  const ok = mod.learnerImportRowSchema.safeParse({ admissionNo:'A1', firstName:'Jane', surname:'', lastName:'', gender:'F' });
  assert.equal(ok.success, true);
  const bad = mod.guardianImportRowSchema.safeParse({ name:'', phone:'123', email:'bad' });
  assert.equal(bad.success, false);
});
