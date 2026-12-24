const { Router } = require('express');
const { ApiError, notFound, conflict, forbidden, parse } = require('../errors');
const { requireUser, requireVerified } = require('../auth');
const { decodeImage } = require('../images');
const { findMatches } = require('../matching');
const { notifyMatches } = require('../notify');
const schemas = require('../schemas');
const out = require('../serialize');

const SELECT = `SELECT i.*, to_char(i.date, 'YYYY-MM-DD') AS date, m.version AS image_version
  FROM items i LEFT JOIN item_images m ON m.item_id = i.id`;

const COLUMNS = {
  title: 'title', category: 'category', location: 'location', date: 'date',
  description: 'description', contactName: 'contact_name', contactPhone: 'contact_phone'
};

async function getItem(db, id) {
  const { rows } = await db.query(`${SELECT} WHERE i.id = $1`, [id]);
  if (!rows[0]) throw notFound('Item');
  return rows[0];
}

/** Locks the item so claims, approvals, edits and deletes on it happen one at a time. */
async function lockItem(t, id) {
  const { rows } = await t.query('SELECT * FROM items WHERE id = $1 FOR UPDATE', [id]);
  if (!rows[0]) throw notFound('Item');
  return rows[0];
}

async function saveImage(t, itemId, image) {
  if (image === null) {
    await t.query('DELETE FROM item_images WHERE item_id = $1', [itemId]);
    await t.query('UPDATE items SET external_image_url = NULL WHERE id = $1', [itemId]);
  } else {
    await t.query(
      `INSERT INTO item_images (item_id, mime, bytes, version) VALUES ($1, $2, $3, $4)
       ON CONFLICT (item_id) DO UPDATE SET mime = $2, bytes = $3, version = $4`,
      [itemId, image.mime, image.bytes, image.version]);
  }
}

const matchesOut = (matches, req) => matches.map((m) => ({
  score: m.score, breakdown: m.breakdown, item: out.item(m.item, req)
}));

function itemRoutes({ db }) {
  const r = Router();

  r.get('/', async (req, res) => {
    const f = parse(schemas.listItems, req.query);
    if (f.mine === 'true' && !req.user) throw new ApiError(401, 'LOGIN_REQUIRED', 'Please log in first.');
    const where = [];
    const params = [];
    const add = (sql, value) => { params.push(value); where.push(sql.replaceAll('?', `$${params.length}`)); };
    for (const key of ['type', 'status', 'category', 'location']) if (f[key]) add(`i.${key} = ?`, f[key]);
    if (f.mine === 'true') add('i.user_id = ?', req.user.id);
    if (f.q) {
      add('(i.title ILIKE ? OR i.description ILIKE ? OR i.location ILIKE ? OR i.category ILIKE ?)',
        `%${f.q.replace(/[\\%_]/g, '\\$&')}%`);
    }
    const filter = where.length ? `WHERE ${where.join(' AND ')}` : '';
    const dir = f.sort === 'oldest' ? 'ASC' : 'DESC';
    const [count, list] = await Promise.all([
      db.query(`SELECT count(*)::int AS total FROM items i ${filter}`, params),
      db.query(`${SELECT} ${filter} ORDER BY i.created_at ${dir}, i.id
        LIMIT $${params.length + 1} OFFSET $${params.length + 2}`, [...params, f.limit, (f.page - 1) * f.limit])
    ]);
    res.json({
      data: list.rows.map((i) => out.item(i, req)),
      meta: { page: f.page, limit: f.limit, total: count.rows[0].total }
    });
  });

  r.post('/', requireVerified, async (req, res) => {
    const b = parse(schemas.createItem, req.body);
    const image = b.image ? decodeImage(b.image) : null;
    const { item, matches } = await db.tx(async (t) => {
      const { rows } = await t.query(
        `INSERT INTO items (user_id, type, title, category, location, date, description, contact_name, contact_phone)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING id`,
        [req.user.id, b.type, b.title, b.category, b.location, b.date, b.description, b.contactName, b.contactPhone]);
      if (image) await saveImage(t, rows[0].id, image);
      const item = await getItem(t, rows[0].id);
      const matches = await findMatches(t, item);
      await notifyMatches(t, item, matches);
      return { item, matches };
    });
    res.status(201).json({ data: out.item(item, req), matches: matchesOut(matches, req) });
  });

  r.get('/:id', async (req, res) => {
    res.json({ data: out.item(await getItem(db, req.params.id), req) });
  });

  r.get('/:id/image', async (req, res) => {
    const { rows } = await db.query('SELECT mime, bytes FROM item_images WHERE item_id = $1', [req.params.id]);
    if (!rows[0]) throw notFound('Image');
    res.set({
      'Content-Type': rows[0].mime,
      'Cache-Control': 'public, max-age=86400',
      'Cross-Origin-Resource-Policy': 'cross-origin' // lets the frontend's domain show it in <img>
    });
    res.end(Buffer.from(rows[0].bytes));
  });

  r.get('/:id/matches', async (req, res) => {
    const item = await getItem(db, req.params.id);
    const matches = item.status === 'open' ? await findMatches(db, item) : [];
    res.json({ data: matchesOut(matches, req) });
  });

  r.patch('/:id', requireUser, async (req, res) => {
    const b = parse(schemas.updateItem, req.body);
    const image = b.image ? decodeImage(b.image) : b.image;
    const item = await db.tx(async (t) => {
      const current = await lockItem(t, req.params.id);
      if (req.user.role !== 'admin') {
        if (current.user_id !== req.user.id) throw forbidden('You can only edit your own posts.');
        if (current.status !== 'open') throw conflict('ITEM_NOT_OPEN', 'Only open posts can be edited.');
      }
      const sets = ['updated_at = now()'];
      const params = [current.id];
      for (const [key, column] of Object.entries(COLUMNS)) {
        if (b[key] !== undefined) sets.push(`${column} = $${params.push(b[key])}`);
      }
      await t.query(`UPDATE items SET ${sets.join(', ')} WHERE id = $1`, params);
      if (image !== undefined) await saveImage(t, current.id, image);
      const updated = await getItem(t, current.id);
      if (updated.status === 'open') await notifyMatches(t, updated, await findMatches(t, updated));
      return updated;
    });
    res.json({ data: out.item(item, req) });
  });

  r.delete('/:id', requireUser, async (req, res) => {
    await db.tx(async (t) => {
      const item = await lockItem(t, req.params.id);
      if (req.user.role !== 'admin') {
        if (item.user_id !== req.user.id) throw forbidden('You can only delete your own posts.');
        if (item.status !== 'open') throw conflict('ITEM_NOT_OPEN', 'Only open posts can be deleted.');
        const { rows } = await t.query("SELECT 1 FROM claims WHERE item_id = $1 AND status = 'pending' LIMIT 1", [item.id]);
        if (rows[0]) throw conflict('CLAIM_PENDING', 'This post has a claim waiting for review, so it cannot be deleted yet.');
      }
      await t.query('DELETE FROM items WHERE id = $1', [item.id]);
    });
    res.status(204).end();
  });

  return r;
}

module.exports = { itemRoutes, getItem, lockItem };
