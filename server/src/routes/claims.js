const { Router } = require('express');
const { notFound, conflict, parse } = require('../errors');
const { requireUser, requireVerified } = require('../auth');
const { lockItem } = require('./items');
const { notify, notifyAdmins } = require('../notify');
const schemas = require('../schemas');
const out = require('../serialize');

const SELECT = `SELECT c.*, row_to_json(u.*) AS claimant,
    (to_jsonb(i.*) || jsonb_build_object('image_version', m.version)) AS item
  FROM claims c JOIN items i ON i.id = c.item_id JOIN users u ON u.id = c.claimant_id
  LEFT JOIN item_images m ON m.item_id = i.id`;

/** Only ever called for the claimant or an admin. */
const claimOut = (c, req) => ({
  ...out.claim(c),
  item: out.item(c.item, req),
  ...(req.user.role === 'admin' ? { claimant: out.user(c.claimant) } : {})
});

async function getClaim(db, id) {
  const { rows } = await db.query(`${SELECT} WHERE c.id = $1`, [id]);
  if (!rows[0]) throw notFound('Claim');
  return rows[0];
}

function claimRoutes({ db }) {
  const r = Router();
  r.use(requireUser);

  // Students get their own claims; admins get everyone's unless they ask for mine=true.
  r.get('/', async (req, res) => {
    const f = parse(schemas.listClaims, req.query);
    const where = ['true'];
    const params = [];
    if (req.user.role !== 'admin' || f.mine === 'true') where.push(`c.claimant_id = $${params.push(req.user.id)}`);
    if (f.status) where.push(`c.status = $${params.push(f.status)}`);
    if (f.itemId) where.push(`c.item_id = $${params.push(f.itemId)}`);
    const filter = `WHERE ${where.join(' AND ')}`;
    const [count, list] = await Promise.all([
      db.query(`SELECT count(*)::int AS total FROM claims c ${filter}`, params),
      db.query(`${SELECT} ${filter} ORDER BY c.created_at DESC, c.id
        LIMIT $${params.length + 1} OFFSET $${params.length + 2}`, [...params, f.limit, (f.page - 1) * f.limit])
    ]);
    res.json({
      data: list.rows.map((c) => claimOut(c, req)),
      meta: { page: f.page, limit: f.limit, total: count.rows[0].total }
    });
  });

  r.get('/:id', async (req, res) => {
    const claim = await getClaim(db, req.params.id);
    // 404 rather than 403, so nobody can probe which claims exist.
    if (req.user.role !== 'admin' && claim.claimant_id !== req.user.id) throw notFound('Claim');
    res.json({ data: claimOut(claim, req) });
  });

  r.post('/', requireVerified, async (req, res) => {
    const b = parse(schemas.createClaim, req.body);
    const claim = await db.tx(async (t) => {
      const item = await lockItem(t, b.itemId);
      if (item.type !== 'found') throw conflict('NOT_CLAIMABLE', 'Only found items can be claimed.');
      if (item.status !== 'open') throw conflict('ITEM_NOT_OPEN', 'This item is no longer open for claims.');
      if (item.user_id === req.user.id) throw conflict('OWN_ITEM', 'You cannot claim an item you posted.');
      const { rows } = await t.query(
        `INSERT INTO claims (item_id, claimant_id, proof_text) VALUES ($1, $2, $3)
         ON CONFLICT DO NOTHING RETURNING id`, [item.id, req.user.id, b.proofText]);
      if (!rows[0]) throw conflict('ALREADY_CLAIMED', 'You already have a claim waiting for review on this item.');
      await notifyAdmins(t, {
        type: 'claim',
        title: 'New Ownership Claim Submitted',
        message: `${req.user.name} submitted a claim on found item "${item.title}".`,
        itemId: item.id
      });
      await notify(t, {
        userId: item.user_id,
        type: 'claim',
        title: 'Someone Claimed an Item You Found',
        message: `A claim on "${item.title}" is being reviewed by campus security.`,
        itemId: item.id
      });
      return getClaim(t, rows[0].id);
    });
    res.status(201).json({ data: claimOut(claim, req) });
  });

  return r;
}

module.exports = { claimRoutes, getClaim, claimOut };
