const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const { postgres, embedded, migrate } = require('../src/db');
const { loadConfig } = require('../src/config');
const { ensureAdmin } = require('../src/setup');
const { createApp } = require('../src/app');

// Uses an in-memory database, or a throwaway schema in TEST_DATABASE_URL if set.
const URL_ = process.env.TEST_DATABASE_URL;
const PASSWORD = 'correct horse 1';
const PNG = `data:image/png;base64,${Buffer.concat([
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(50)]).toString('base64')}`;
const PROOF = 'It has a red sticker under the battery cover.';

const mails = [];
let db, server, base, dropSchema;
const people = {};

async function call(method, path, { as, body, headers = {}, at = base } = {}) {
  const res = await fetch(at + path, {
    method,
    headers: {
      ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      ...(as ? { Authorization: `Bearer ${as.token ?? as}` } : {}),
      ...headers
    },
    body: body === undefined ? undefined : typeof body === 'string' ? body : JSON.stringify(body)
  });
  const raw = await res.text();
  return { status: res.status, headers: res.headers, raw, body: raw.startsWith('{') ? JSON.parse(raw) : null };
}

const listen = (app) => new Promise((ok) => { const s = app.listen(0, '127.0.0.1', () => ok(s)); });
const config = (extra) => ({ ...loadConfig({}), rateLimits: false, verifyEmails: true, ...extra });
const today = new Date().toISOString().slice(0, 10);
const itemBody = (over = {}) => ({
  type: 'found', title: 'Black Casio calculator', category: 'Calculator', location: 'Main Library',
  date: today, contactName: 'Finder', contactPhone: '0240000000', ...over
});
const post = async (as, over) => {
  const r = await call('POST', '/items', { as, body: itemBody(over) });
  assert.equal(r.status, 201, r.raw);
  return r.body.data;
};
const claimItem = (as, itemId) => call('POST', '/claims', { as, body: { itemId, proofText: PROOF } });

before(async () => {
  if (URL_) {
    const schema = `test_${crypto.randomBytes(6).toString('hex')}`;
    const admin = postgres(URL_);
    await admin.query(`CREATE SCHEMA ${schema}`);
    db = postgres(URL_, { options: `-c search_path=${schema}` });
    dropSchema = async () => { await admin.query(`DROP SCHEMA ${schema} CASCADE`); await admin.close(); };
  } else db = await embedded();
  await migrate(db);
  await migrate(db); // running it again must be harmless
  await ensureAdmin(db, { email: 'admin@example.com', password: 'a-long-admin-password', name: 'Admin' });
  server = await listen(createApp({ db, config: config(), mailer: async (m) => { mails.push(m); } }));
  base = `http://127.0.0.1:${server.address().port}/api/v1`;

  const login = await call('POST', '/auth/login', { body: { email: 'admin@example.com', password: 'a-long-admin-password' } });
  people.admin = { ...login.body.data.user, token: login.body.data.token };
  await Promise.all(['ama', 'kofi', 'esi'].map(async (name) => {
    const r = await call('POST', '/auth/signup', { body: { name, email: `${name}@example.com`, password: PASSWORD } });
    assert.equal(r.status, 201, r.raw);
    people[name] = { ...r.body.data.user, token: r.body.data.token };
  }));
  await db.query('UPDATE users SET email_verified_at = now()');
});

after(async () => {
  server?.closeAllConnections();
  server?.close();
  await db?.close();
  await dropSchema?.();
});

async function mailsTo(to, subject, n) {
  const find = () => mails.filter((m) => m.to === to && subject.test(m.subject));
  for (let i = 0; i < 100 && find().length < n; i++) await new Promise((ok) => setTimeout(ok, 20));
  assert.equal(find().length, n);
  return find();
}

test('an unverified email cannot post, claim, see phone numbers or become admin', async () => {
  const email = 'verify@example.com';
  const r = (await call('POST', '/auth/signup', { body: { name: 'Verify', email, password: PASSWORD } })).body.data;
  const as = { ...r.user, token: r.token };
  assert.equal(as.emailVerified, false);
  const item = await post(people.ama);
  assert.equal((await call('POST', '/items', { as, body: itemBody() })).body.error.code, 'EMAIL_NOT_VERIFIED');
  assert.equal((await claimItem(as, item.id)).body.error.code, 'EMAIL_NOT_VERIFIED');
  assert.equal((await call('GET', `/items/${item.id}`, { as })).body.data.contactPhone, null);
  const promote = () => call('PATCH', `/admin/users/${as.id}/role`, { as: people.admin, body: { role: 'admin' } });
  assert.equal((await promote()).body.error.code, 'EMAIL_NOT_VERIFIED');

  const codeFrom = (m) => /is (\d{6})/.exec(m.text)[1];
  const verify = (code, who = as) => call('POST', '/auth/verify-email', { as: who, body: { code } });
  const first = codeFrom((await mailsTo(email, /code$/, 1))[0]);
  const wrong = first === '000000' ? '111111' : '000000';
  assert.equal((await call('POST', '/auth/resend-code', { as })).status, 429);
  const guesses = await Promise.all(Array.from({ length: 6 }, () => verify(wrong)));
  assert.equal(guesses.filter((g) => g.body.error.code === 'WRONG_CODE').length, 5);
  assert.equal((await verify(first)).body.error.code, 'CODE_EXPIRED'); // locked, even with the right code

  await db.query("UPDATE email_codes SET created_at = now() - interval '2 minutes'");
  assert.equal((await call('POST', '/auth/resend-code', { as })).status, 200);
  const second = codeFrom((await mailsTo(email, /code$/, 2))[1]);
  assert.equal((await verify(second)).body.data.emailVerified, true);
  assert.equal((await claimItem(as, item.id)).status, 201);
  assert.equal((await call('POST', '/auth/resend-code', { as })).body.error.code, 'NOT_NEEDED');
});

test('without an email account, nobody needs to verify and reset is off in production', async () => {
  const s = await listen(createApp({ db, config: config({ verifyEmails: false, passwordReset: false }), mailer: async () => assert.fail('sent an email') }));
  const at = `http://127.0.0.1:${s.address().port}/api/v1`;
  try {
    const { user, token } = (await call('POST', '/auth/signup', { at, body: { name: 'No Mail', email: 'nomail@example.com', password: PASSWORD } })).body.data;
    assert.equal(user.canPost, true);
    const item = await call('POST', '/items', { at, as: token, body: itemBody() });
    assert.equal(item.status, 201);
    assert.equal(item.body.data.contactPhone, '0240000000');
    assert.equal((await call('PATCH', `/admin/users/${user.id}/role`, { at, as: people.admin, body: { role: 'admin' } })).status, 200);
    await call('PATCH', `/admin/users/${user.id}/role`, { at, as: people.admin, body: { role: 'student' } });
    assert.equal((await call('POST', '/auth/forgot-password', { at, body: { email: 'nomail@example.com' } })).status, 503);
    assert.equal((await call('GET', '/options', { at })).body.data.passwordReset, false);
    // Turning email on later asks the same person to verify.
    assert.equal((await call('GET', '/auth/me', { as: token })).body.data.canPost, false);
  } finally { s.closeAllConnections(); s.close(); }
});

test('passwords are hashed and never returned', async () => {
  const { rows } = await db.query('SELECT password_hash FROM users');
  for (const r of rows) assert.match(r.password_hash, /^scrypt\$/);
  for (const path of ['/auth/me', '/admin/users', '/claims', '/items']) {
    const r = await call('GET', path, { as: people.admin });
    assert.equal(r.status, 200);
    assert.doesNotMatch(r.raw, /scrypt|password/i);
  }
});

test('signup cannot create an admin, duplicate an email or use a weak password', async () => {
  const body = { name: 'Eve', email: 'eve@example.com', password: PASSWORD };
  assert.equal((await call('POST', '/auth/signup', { body: { ...body, role: 'admin' } })).status, 400);
  assert.equal((await call('POST', '/auth/signup', { body: { ...body, password: 'short' } })).status, 400);
  assert.equal((await call('POST', '/auth/signup', { body: { ...body, email: 'AMA@example.com' } })).body.error.code, 'EMAIL_TAKEN');
  assert.equal(people.ama.role, 'student');
});

test('login failures look the same for unknown emails and wrong passwords', async () => {
  const a = await call('POST', '/auth/login', { body: { email: 'ama@example.com', password: 'wrong' } });
  const b = await call('POST', '/auth/login', { body: { email: 'nobody@example.com', password: 'wrong' } });
  assert.equal(a.status, 401);
  assert.equal(a.raw, b.raw);
});

test('logout, expiry and password change end sessions', async () => {
  const login = async (password = PASSWORD) =>
    (await call('POST', '/auth/login', { body: { email: 'esi@example.com', password } })).body.data?.token;
  const [one, two, three] = [await login(), await login(), await login()];
  assert.equal((await call('POST', '/auth/logout', { as: one })).status, 204);
  assert.equal((await call('GET', '/auth/me', { as: one })).status, 401);

  const hash = crypto.createHash('sha256').update(two).digest('hex');
  await db.query("UPDATE sessions SET expires_at = now() - interval '1 minute' WHERE token_hash = $1", [hash]);
  assert.equal((await call('GET', '/auth/me', { as: two })).status, 401);

  const change = (currentPassword) => call('POST', '/auth/change-password', { as: three, body: { currentPassword, newPassword: 'a new password' } });
  assert.equal((await change('wrong')).status, 403);
  assert.equal((await change(PASSWORD)).status, 204);
  assert.equal((await call('GET', '/auth/me', { as: three })).status, 200);
  assert.equal((await call('GET', '/auth/me', { as: people.esi })).status, 401);
  assert.equal(await login(), undefined);
  people.esi.token = await login('a new password');
  assert.ok(people.esi.token);
});

test('tokens survive common paste mistakes, and broken ones are explained', async () => {
  const me = (Authorization) => call('GET', '/auth/me', { headers: { Authorization } });
  const { token } = people.ama;
  for (const h of [`Bearer ${token}`, `Bearer Bearer ${token}`, `Bearer "${token}"`, `Bearer "${token}",`]) {
    assert.equal((await me(h)).status, 200, h);
  }
  for (const h of ['Bearer nonsense', `Bearer ${token.slice(1)}`, token]) {
    const r = await me(h);
    assert.equal(r.status, 401);
    assert.match(r.body.error.message, /not a valid token/);
  }
  assert.match((await me(`Bearer ${'x'.repeat(43)}`)).body.error.message, /logged out/);
});

test('guests can browse but not write, and do not see phone numbers', async () => {
  const item = await post(people.ama);
  const guest = await call('GET', `/items/${item.id}`);
  assert.equal(guest.status, 200);
  assert.equal(guest.body.data.contactPhone, null);
  assert.equal((await call('GET', `/items/${item.id}`, { as: people.kofi })).body.data.contactPhone, '0240000000');
  for (const [m, p] of [['POST', '/items'], ['PATCH', `/items/${item.id}`], ['DELETE', `/items/${item.id}`],
    ['GET', '/items?mine=true'], ['GET', '/claims'], ['POST', '/claims'], ['GET', '/notifications'], ['GET', '/auth/me'], ['GET', '/admin/stats']]) {
    assert.equal((await call(m, p, { body: m === 'GET' ? undefined : {} })).status, 401, `${m} ${p}`);
  }
});

test('students cannot use any admin endpoint', async () => {
  for (const [m, p] of [['GET', '/admin/stats'], ['GET', '/admin/users'], ['POST', '/admin/claims/x/approve'],
    ['POST', '/admin/claims/x/reject'], ['PATCH', '/admin/items/x/status'], ['PATCH', `/admin/users/${people.ama.id}/role`]]) {
    assert.equal((await call(m, p, { as: people.ama, body: m === 'GET' ? undefined : { role: 'admin' } })).status, 403, `${m} ${p}`);
  }
});

test('only the owner can edit or delete a post, and cannot set status or owner', async () => {
  const item = await post(people.ama);
  const edit = (as, body) => call('PATCH', `/items/${item.id}`, { as, body });
  assert.equal((await edit(people.kofi, { title: 'Hijacked title' })).status, 403);
  assert.equal((await call('DELETE', `/items/${item.id}`, { as: people.kofi })).status, 403);
  assert.equal((await edit(people.ama, { status: 'returned' })).status, 400);
  assert.equal((await edit(people.ama, { userId: people.kofi.id })).status, 400);
  const ok = await edit(people.ama, { title: 'Updated title' });
  assert.equal(ok.body.data.title, 'Updated title');
  assert.equal(ok.body.data.location, 'Main Library');
  assert.equal((await call('DELETE', `/items/${item.id}`, { as: people.ama })).status, 204);
  assert.equal((await call('GET', `/items/${item.id}`)).status, 404);
});

test('claim rules and privacy of the secret proof', async () => {
  const item = await post(people.ama);
  const lost = await post(people.ama, { type: 'lost' });
  assert.equal((await claimItem(people.ama, item.id)).body.error.code, 'OWN_ITEM');
  assert.equal((await claimItem(people.kofi, lost.id)).body.error.code, 'NOT_CLAIMABLE');
  assert.equal((await claimItem(people.kofi, 'missing')).status, 404);
  assert.equal((await call('POST', '/claims', { as: people.kofi, body: { itemId: item.id, proofText: 'too short' } })).status, 400);
  const claim = await claimItem(people.kofi, item.id);
  assert.equal(claim.status, 201, claim.raw);
  const { id } = claim.body.data;
  assert.equal((await claimItem(people.kofi, item.id)).body.error.code, 'ALREADY_CLAIMED');

  for (const other of [people.ama, people.esi]) {
    assert.equal((await call('GET', `/claims/${id}`, { as: other })).status, 404);
    for (const p of [`/claims?itemId=${item.id}`, '/notifications', `/items/${item.id}`]) {
      assert.doesNotMatch((await call('GET', p, { as: other })).raw, /red sticker/);
    }
  }
  assert.equal((await call('GET', `/claims/${id}`, { as: people.kofi })).body.data.claimant, undefined);
  const seen = (await call('GET', `/claims/${id}`, { as: people.admin })).body.data;
  assert.equal(seen.proofText, PROOF);
  assert.equal((await call('GET', '/claims?mine=true', { as: people.admin })).body.meta.total, 0);
  assert.ok((await call('GET', '/claims', { as: people.admin })).body.meta.total > 0);
  assert.equal(seen.claimant.email, 'kofi@example.com');
  assert.match(seen.createdAt, /Z$/);
  assert.equal((await call('DELETE', `/items/${item.id}`, { as: people.ama })).body.error.code, 'CLAIM_PENDING');
});

test('approving a claim rejects rivals, notifies people and allows handover', async () => {
  const item = await post(people.ama, { title: 'Approval flow item' });
  const a = (await claimItem(people.kofi, item.id)).body.data;
  const b = (await claimItem(people.esi, item.id)).body.data;
  const status = (s) => call('PATCH', `/admin/items/${item.id}/status`, { as: people.admin, body: { status: s } });
  assert.equal((await status('returned')).body.error.code, 'CLAIM_NOT_APPROVED');

  // Two admins clicking approve on rival claims at once: exactly one wins.
  const results = await Promise.all([a, b].map((c) => call('POST', `/admin/claims/${c.id}/approve`, { as: people.admin })));
  assert.deepEqual(results.map((r) => r.status).sort(), [200, 409]);
  const winner = results[0].status === 200 ? people.kofi : people.esi;
  const loser = winner === people.kofi ? people.esi : people.kofi;
  const latest = async (as) => (await call('GET', '/notifications', { as })).body.data.find((n) => n.itemId === item.id).title;
  assert.equal(await latest(winner), 'Ownership Claim Approved!');
  assert.equal(await latest(loser), 'Claim Not Approved');

  assert.equal((await call('GET', `/items/${item.id}`)).body.data.status, 'claimed');
  assert.equal((await claimItem(loser, item.id)).body.error.code, 'ITEM_NOT_OPEN');
  assert.equal((await status('returned')).body.data.status, 'returned');
  assert.equal((await status('open')).body.data.status, 'open');
  const claims = (await call('GET', `/claims?itemId=${item.id}`, { as: people.admin })).body.data;
  assert.ok(claims.every((c) => c.status === 'rejected'));
});

test('matching notifies both owners once and marks are private', async () => {
  const lost = await post(people.kofi, { type: 'lost', title: 'Silver Lenovo flash drive', category: 'Flash drive', location: 'Brunei' });
  const r = await call('POST', '/items', { as: people.esi, body: itemBody({ title: 'Lenovo flash drive silver', category: 'Flash drive', location: 'Brunei' }) });
  assert.equal(r.body.matches[0].item.id, lost.id);
  assert.equal(r.body.matches[0].score, 100);
  await call('PATCH', `/items/${lost.id}`, { as: people.kofi, body: { description: 'edited' } });
  const mine = async (as, itemId) => (await call('GET', '/notifications?limit=100', { as })).body.data.filter((n) => n.type === 'match' && n.itemId === itemId);
  const forKofi = await mine(people.kofi, r.body.data.id);
  assert.equal(forKofi.length, 1);
  assert.equal((await mine(people.esi, lost.id)).length, 1);

  assert.equal((await call('POST', `/notifications/${forKofi[0].id}/read`, { as: people.esi })).status, 404);
  assert.equal((await call('POST', `/notifications/${forKofi[0].id}/read`, { as: people.kofi })).body.data.read, true);
  await call('POST', '/notifications/read-all', { as: people.kofi });
  assert.equal((await call('GET', '/notifications', { as: people.kofi })).body.meta.unread, 0);
  assert.equal((await call('GET', `/items/${lost.id}/matches`)).body.data[0].item.id, r.body.data.id);
});

test('search, filters and paging', async () => {
  for (let n = 0; n < 3; n++) await post(people.ama, { title: `Zebra 100% bottle ${n}`, category: 'Bottle', location: 'Great Hall' });
  const find = (q) => call('GET', `/items?${new URLSearchParams(q)}`);
  const page = await find({ q: 'zebra', limit: 2, page: 2 });
  assert.equal(page.body.meta.total, 3);
  assert.equal(page.body.data.length, 1);
  assert.equal((await find({ q: '100%' })).body.meta.total, 3);
  assert.equal((await find({ q: 'z%a' })).body.meta.total, 0);
  assert.equal((await find({ q: "'; DROP TABLE items; --" })).body.meta.total, 0);
  assert.equal((await find({ q: 'zebra', category: 'Bag' })).body.meta.total, 0);
  assert.equal((await find({ limit: 1000 })).status, 400);
  assert.equal((await find({ category: 'Spaceship' })).status, 400);
  const mine = await call('GET', '/items?mine=true&limit=100', { as: people.ama });
  assert.ok(mine.body.data.length && mine.body.data.every((i) => i.userId === people.ama.id));
});

test('photos are stored, served across domains and validated', async () => {
  const item = await post(people.ama, { image: PNG });
  const res = await fetch(item.imageUrl);
  assert.equal(res.status, 200);
  assert.equal(res.headers.get('content-type'), 'image/png');
  assert.equal(res.headers.get('cross-origin-resource-policy'), 'cross-origin');
  assert.equal((await res.arrayBuffer()).byteLength, 58);
  const send = (image) => call('POST', '/items', { as: people.ama, body: itemBody({ image }) });
  assert.equal((await send(`data:image/png;base64,${Buffer.from('<script>').toString('base64')}`)).status, 400);
  assert.equal((await send('https://example.com/tracker.png')).status, 400);
  assert.equal((await send(`data:image/png;base64,${'A'.repeat(700_000)}`)).status, 400);
  assert.equal((await send('A'.repeat(1_100_000))).status, 413);
  await call('PATCH', `/items/${item.id}`, { as: people.ama, body: { image: null } });
  assert.equal((await fetch(item.imageUrl)).status, 404);
});

test('errors use one format and bad input is explained', async () => {
  const r = await call('POST', '/items', { as: people.ama, body: itemBody({ title: 'x', date: '2999-01-01' }) });
  assert.equal(r.status, 400);
  assert.deepEqual(r.body.error.details.map((d) => d.field).sort(), ['date', 'title']);
  assert.equal((await call('POST', '/auth/login', { body: '{oops' })).body.error.code, 'INVALID_JSON');
  assert.equal((await call('GET', '/nope')).body.error.code, 'NOT_FOUND');
  assert.equal((await call('POST', '/reset')).status, 404);
  assert.equal((await call('GET', '/items/%00')).status, 400);
  assert.equal((await call('GET', '/items?q=%00')).status, 400);
});

test('admins manage roles but not their own', async () => {
  const role = (id, r) => call('PATCH', `/admin/users/${id}/role`, { as: people.admin, body: { role: r } });
  assert.equal((await role(people.admin.id, 'student')).body.error.code, 'OWN_ROLE');
  assert.equal((await role(people.esi.id, 'admin')).status, 200);
  assert.equal((await call('GET', '/admin/stats', { as: people.esi })).status, 200);
  await role(people.esi.id, 'student');
  assert.equal((await call('GET', '/admin/stats', { as: people.esi })).status, 403);
});

test('only the listed frontend may call from a browser, and login is rate limited', async () => {
  const s = await listen(createApp({ db, config: config({ rateLimits: true, corsOrigins: ['https://findit.example'] }) }));
  const at = `http://127.0.0.1:${s.address().port}/api/v1`;
  try {
    const cors = async (Origin) => (await call('GET', '/options', { at, headers: { Origin } })).headers.get('access-control-allow-origin');
    assert.equal(await cors('https://findit.example'), 'https://findit.example');
    assert.notEqual(await cors('https://evil.example'), 'https://evil.example');
    const attempt = (email) => call('POST', '/auth/login', { at, body: { email, password: 'wrong' } });
    const tries = await Promise.all(Array.from({ length: 11 }, () => attempt('ama@example.com')));
    assert.equal(tries.filter((t) => t.status === 429).length, 1);
    assert.equal((await attempt('kofi@example.com')).status, 401); // other accounts unaffected
  } finally { s.closeAllConnections(); s.close(); }
});

test('password reset: private, single use, expires and logs out every device', async () => {
  const email = 'reset@example.com';
  const { token: old, user } = (await call('POST', '/auth/signup', { body: { name: 'Reset', email, password: PASSWORD } })).body.data;
  const forgot = (address) => call('POST', '/auth/forgot-password', { body: { email: address } });
  const reset = (token) => call('POST', '/auth/reset-password', { body: { token, newPassword: 'brand new pass' } });
  const mailed = async (n) => {
    const found = await mailsTo(email, /^Reset/, n);
    return new URL(/http\S+/.exec(found[n - 1].text)[0]).searchParams.get('token');
  };

  const unknown = await forgot('nobody@example.com');
  const known = await forgot(email);
  assert.equal(known.status, 202);
  assert.equal(unknown.raw, known.raw);
  const first = await mailed(1);
  assert.doesNotMatch(JSON.stringify((await db.query('SELECT * FROM password_resets')).rows), new RegExp(first));

  await db.query("UPDATE password_resets SET expires_at = now() - interval '1 minute', created_at = now() - interval '2 minutes'");
  assert.equal((await reset(first)).body.error.code, 'BAD_RESET_TOKEN');
  await forgot(email);
  const second = await mailed(2);
  assert.equal((await reset(first)).status, 400);
  const both = await Promise.all([reset(second), reset(second)]);
  assert.deepEqual(both.map((r) => r.status).sort(), [204, 400]);
  assert.equal((await call('GET', '/auth/me', { as: old })).status, 401);
  assert.ok((await db.query('SELECT email_verified_at FROM users WHERE id = $1', [user.id])).rows[0].email_verified_at);
  assert.equal((await call('POST', '/auth/login', { body: { email, password: PASSWORD } })).status, 401);
  assert.equal((await call('POST', '/auth/login', { body: { email, password: 'brand new pass' } })).status, 200);
});

test('the docs list exactly the endpoints that exist', async () => {
  const root = base.replace('/api/v1', '');
  assert.equal((await fetch(`${root}/docs/`)).status, 200);
  assert.equal((await fetch(`${root}/reset-password`)).status, 200);
  const spec = await (await fetch(`${root}/openapi.json`)).json();
  const documented = Object.entries(spec.paths).flatMap(([p, ops]) =>
    Object.keys(ops).filter((m) => m !== 'parameters').map((m) => `${m} ${p.replaceAll('{id}', ':id')}`));
  const files = { auth: '/auth', items: '/items', claims: '/claims', notifications: '/notifications', admin: '/admin' };
  const real = ['get /options'];
  for (const [file, prefix] of Object.entries(files)) {
    const source = require('node:fs').readFileSync(require.resolve(`../src/routes/${file}`), 'utf8');
    for (const [, m, p] of source.matchAll(/\br\.(get|post|patch|delete)\('([^']+)'/g)) real.push(`${m} ${prefix}${p === '/' ? '' : p}`);
  }
  assert.deepEqual(documented.sort(), real.sort());
});
