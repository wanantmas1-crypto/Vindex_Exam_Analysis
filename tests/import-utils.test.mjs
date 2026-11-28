import test from 'node:test';
import assert from 'node:assert/strict';

test('asString finds normalized keys', async () => {
  const mod = await import('../src/lib/import-utils.ts');
  assert.equal(mod.asString({ admissionno: 'A1' }, 'admissionNo', 'admission_no'), 'A1');
  assert.equal(mod.asString({ firstname: 'Jane' }, 'firstName', 'first_name'), 'Jane');
  assert.equal(mod.asString({}, 'missing'), '');
});
