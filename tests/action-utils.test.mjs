import test from 'node:test';
import assert from 'node:assert/strict';

test('action-utils ok/fail/zodFieldErrors', async () => {
  const mod = await import('../src/lib/action-utils.ts');
  const { ErrorCodes } = await import('../src/lib/error-codes.ts');
  assert.deepEqual(mod.ok({ x: 1 }), { ok: true, data: { x: 1 } });
  const bad = mod.fail('Nope', ErrorCodes.FORBIDDEN, { name: 'Required' });
  assert.equal(bad.ok, false);
  assert.equal(bad.code, 'FORBIDDEN');
  assert.equal(bad.fieldErrors.name, 'Required');
});
