const { hashPassword } = require('./auth');

/** Creates the first admin from ADMIN_EMAIL / ADMIN_PASSWORD. Does nothing once any admin exists. */
async function ensureAdmin(db, { email, password, name }) {
  const { rows } = await db.query("SELECT 1 FROM users WHERE role = 'admin' LIMIT 1");
  if (rows[0]) return;
  if (!email || !password) {
    console.warn('No admin account exists. Set ADMIN_EMAIL and ADMIN_PASSWORD, then restart.');
    return;
  }
  if (password.length < 12) throw new Error('ADMIN_PASSWORD must be at least 12 characters.');
  const created = await db.query(
    `INSERT INTO users (name, email, password_hash, role, email_verified_at) VALUES ($1, $2, $3, 'admin', now())
     ON CONFLICT (email) DO NOTHING RETURNING id`, [name, email, await hashPassword(password)]);
  // Never promote an existing account: whoever signed up with that email chose its password.
  if (!created.rows[0]) throw new Error('ADMIN_EMAIL already belongs to a student account. Use a different email.');
  console.log('Created the first admin account.');
}

/** Fills an empty embedded database with the demo accounts. Never used with DATABASE_URL. */
async function seedDemo(db) {
  const { rows } = await db.query('SELECT 1 FROM users LIMIT 1');
  if (rows[0]) return;
  const demo = require('../seed/demo.json');
  const hashes = await Promise.all(demo.users.map((u) => hashPassword(u.password)));
  await db.tx(async (t) => {
    for (const [n, u] of demo.users.entries()) {
      await t.query(
        `INSERT INTO users (id, name, email, password_hash, role, index_number, department, hall, phone, avatar, email_verified_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, now())`,
        [u.id, u.name, u.email, hashes[n], u.role, u.indexNumber, u.department, u.hall, u.phone, u.avatar]);
    }
    for (const i of demo.items) {
      await t.query(
        `INSERT INTO items (id, user_id, type, title, category, location, date, description,
           contact_name, contact_phone, external_image_url, status, created_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)`,
        [i.id, i.userId, i.type, i.title, i.category, i.location, i.date, i.description,
          i.contactName, i.contactPhone, i.imageUrl, i.status, i.createdAt]);
    }
    for (const c of demo.claims) {
      await t.query(
        `INSERT INTO claims (id, item_id, claimant_id, proof_text, status, admin_notes, resolved_at, created_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
        [c.id, c.itemId, c.claimantId, c.proofText, c.status, c.adminNotes || '', c.resolvedAt || null, c.createdAt]);
    }
    for (const n of demo.notifications) {
      await t.query(
        `INSERT INTO notifications (id, user_id, type, title, message, item_id, read, created_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
        [n.id, n.userId, n.type, n.title, n.message, n.itemId, n.read, n.createdAt]);
    }
  });
  console.log('Loaded demo accounts and items.');
}

module.exports = { ensureAdmin, seedDemo };
