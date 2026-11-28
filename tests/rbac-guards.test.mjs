import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

function walk(d){let r=[];for(const f of fs.readdirSync(d)){const x=path.join(d,f);const s=fs.statSync(x);if(s.isDirectory())r.push(...walk(x));else r.push(x)}return r}

test('all API routes have auth and apiError', () => {
  const root = path.resolve('src/app/api');
  for (const f of walk(root).filter(f=>f.endsWith('route.ts'))) {
    const c = fs.readFileSync(f,'utf8');
    assert.match(c, /requireApiAdmin|requireApiSession|getSession\(|DELIVERY_WEBHOOK_SECRET/, `missing auth in ${f}`);
    assert.match(c, /apiError/, `missing apiError in ${f}`);
  }
});

test('server action files have role/session guard', () => {
  for (const f of walk(path.resolve('src')).filter(f=>/\.(ts|tsx)$/.test(f))) {
    const c = fs.readFileSync(f,'utf8');
    if (!c.includes('"use server"')) continue;
    // public auth actions allowed
    if (f.endsWith('login\\actions.ts') || f.endsWith('parents\\page.tsx')) continue;
    assert.match(c, /getSession\(|assertAdmin|canEnterMarks|canManageSchool/, `missing role guard in ${f}`);
  }
});
