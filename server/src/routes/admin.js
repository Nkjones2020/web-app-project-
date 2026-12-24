const { Router } = require('express');
const { notFound, conflict, parse } = require('../errors');
const { requireAdmin } = require('../auth');
const { getItem, lockItem } = require('./items');
const { getClaim, claimOut } = require('./claims');
const { notify } = require('../notify');
const schemas = require('../schemas');
const out = require('../serialize');

const REJECTED = 'Proof details did not sufficiently match physical item characteristics.';
const APPROVED = 'Verified. Ready for collection.';

module.exports = ({ db, config }) => {
  const r = Router();
  r.use(requireAdmin);

  r.get('/stats', async (req, res) => {
    const { rows } = await db.query(`SELECT
      (SELECT count(*)::int FROM items WHERE status = 'open') AS "openItems",
      (SELECT count(*)::int FROM items WHERE status = 'claimed') AS "claimedItems",
      (SELECT count(*)::int FROM items WHERE status = 'returned') AS "returnedItems",
      (SELECT count(*)::int FROM claims WHERE status = 'pending') AS "pendingClaims",
      (SELECT count(*)::int FROM users) AS "users"`);
    res.json({ data: rows[0] });
  });

  const resolve = (t, id, status, notes, adminId) => t.query(
    'UPDATE claims SET status = $2, admin_notes = $3, resolved_by = $4, resolved_at = now() WHERE id = $1',
    [id, status, notes, adminId]);

  const tellRejected = (t, claim, item) => notify(t, {
    userId: claim.claimant_id,
    type: 'claim',
    title: 'Claim Not Approved',
    message: `Your claim for "${item.title}" could not be confirmed.`,
    itemId: item.id
  });

  /** Locks the item first (same order as everywhere else), then re-reads the claim. */
  async function pendingClaim(t, id) {
    const item = await lockItem(t, (await getClaim(t, id)).item_id);
    const claim = await getClaim(t, id);
    if (claim.status !== 'pending') throw conflict('CLAIM_RESOLVED', `This claim was already ${claim.status}.`);
    return { claim, item };
  }

  r.post('/claims/:id/approve', async (req, res) => {
    const b = parse(schemas.resolveClaim, req.body);
    const result = await db.tx(async (t) => {
      const { claim, item } = await pendingClaim(t, req.params.id);
      if (item.status !== 'open') throw conflict('ITEM_NOT_OPEN', 'This item is no longer open.');
      await resolve(t, claim.id, 'approved', b.notes || APPROVED, req.user.id);
      await t.query("UPDATE items SET status = 'claimed', updated_at = now() WHERE id = $1", [item.id]);
      const { rows: others } = await t.query(
        "SELECT id, claimant_id FROM claims WHERE item_id = $1 AND status = 'pending'", [item.id]);
      for (const other of others) {
        await resolve(t, other.id, 'rejected', 'Another claimant provided confirmed matching proof.', req.user.id);
        await tellRejected(t, other, item);
      }
      await notify(t, {
        userId: claim.claimant_id,
        type: 'claim',
        title: 'Ownership Claim Approved!',
        message: `Your claim for "${item.title}" has been verified. Present your student ID for pickup.`,
        itemId: item.id
      });
      return getClaim(t, claim.id);
    });
    res.json({ data: claimOut(result, req) });
  });

  r.post('/claims/:id/reject', async (req, res) => {
    const b = parse(schemas.resolveClaim, req.body);
    const result = await db.tx(async (t) => {
      const { claim, item } = await pendingClaim(t, req.params.id);
      await resolve(t, claim.id, 'rejected', b.notes || REJECTED, req.user.id);
      await tellRejected(t, claim, item);
      return getClaim(t, claim.id);
    });
    res.json({ data: claimOut(result, req) });
  });

  // "claimed" is only reachable by approving a claim. "open" undoes a mistaken approval.
  r.patch('/items/:id/status', async (req, res) => {
    const { status } = parse(schemas.setItemStatus, req.body);
    const item = await db.tx(async (t) => {
      const current = await lockItem(t, req.params.id);
      if (status === 'returned' && current.type === 'found' && current.status === 'open') {
        throw conflict('CLAIM_NOT_APPROVED', 'Approve a claim before marking a found item as returned.');
      }
      if (status === 'open') {
        const { rows } = await t.query(
          "SELECT id, claimant_id FROM claims WHERE item_id = $1 AND status = 'approved'", [current.id]);
        for (const claim of rows) {
          await resolve(t, claim.id, 'rejected', 'Approval withdrawn: the item was reopened.', req.user.id);
          await tellRejected(t, claim, current);
        }
      }
      await t.query('UPDATE items SET status = $2, updated_at = now() WHERE id = $1', [current.id, status]);
      return getItem(t, current.id);
    });
    res.json({ data: out.item(item, req) });
  });

  r.get('/users', async (req, res) => {
    const f = parse(schemas.listUsers, req.query);
    const params = [`%${(f.q || '').replace(/[\\%_]/g, '\\$&')}%`];
    const filter = 'WHERE name ILIKE $1 OR email ILIKE $1';
    const [count, list] = await Promise.all([
      db.query(`SELECT count(*)::int AS total FROM users ${filter}`, params),
      db.query(`SELECT * FROM users ${filter} ORDER BY created_at DESC, id LIMIT $2 OFFSET $3`,
        [...params, f.limit, (f.page - 1) * f.limit])
    ]);
    res.json({ data: list.rows.map(out.user), meta: { page: f.page, limit: f.limit, total: count.rows[0].total } });
  });

  r.patch('/users/:id/role', async (req, res) => {
    const { role } = parse(schemas.setRole, req.body);
    // Prevents locking everyone out: the last admin can never demote themselves.
    if (req.params.id === req.user.id) throw conflict('OWN_ROLE', 'You cannot change your own role.');
    const { rows } = await db.query(
      `UPDATE users SET role = $2 WHERE id = $1 AND ($2 = 'student' OR $3 OR email_verified_at IS NOT NULL) RETURNING *`,
      [req.params.id, role, !config.verifyEmails]);
    if (!rows[0]) {
      const { rows: exists } = await db.query('SELECT 1 FROM users WHERE id = $1', [req.params.id]);
      if (!exists[0]) throw notFound('User');
      throw conflict('EMAIL_NOT_VERIFIED', 'This person must verify their email before becoming an admin.');
    }
    res.json({ data: out.user(rows[0]) });
  });

  return r;
};
