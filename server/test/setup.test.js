const { test } = require('node:test');
const assert = require('node:assert/strict');
const { embedded, migrate } = require('../src/db');
const { loadConfig } = require('../src/config');
const { ensureAdmin, seedDemo } = require('../src/setup');

test('production refuses unsafe settings; first admin never takes over an account', async () => {
  assert.throws(() => loadConfig({ NODE_ENV: 'production' }), /DATABASE_URL, CORS_ORIGINS/);
  assert.throws(() => loadConfig({ CORS_ORIGINS: '*' }), /exact sites/);
  const live = { NODE_ENV: 'production', DATABASE_URL: 'x', CORS_ORIGINS: 'https://x.example', SMTP_URL: 'smtp://x', MAIL_FROM: 'a@b.co' };
  assert.throws(() => loadConfig(live), /PUBLIC_API_URL/);
  assert.equal(loadConfig({ ...live, PUBLIC_API_URL: 'https://api.example/' }).resetUrl, 'https://api.example/reset-password');
  assert.equal(loadConfig({ ...live, SMTP_URL: '' }).verifyEmails, false);
  assert.equal(loadConfig({}).host, '127.0.0.1');
  const fresh = await embedded();
  await migrate(fresh);
  await assert.rejects(ensureAdmin(fresh, { email: 'a@b.co', password: 'short', name: 'A' }), /12 characters/);
  await fresh.query("INSERT INTO users (name, email, password_hash) VALUES ('x', 'a@b.co', 'x')");
  await assert.rejects(ensureAdmin(fresh, { email: 'a@b.co', password: 'long-enough-password', name: 'A' }), /already belongs/);
  await fresh.query('DELETE FROM users');
  await seedDemo(fresh);
  await seedDemo(fresh);
  assert.equal((await fresh.query('SELECT count(*)::int AS n FROM items')).rows[0].n, 20);
  await fresh.close();
});
