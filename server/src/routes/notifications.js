const { Router } = require('express');
const { notFound, parse } = require('../errors');
const { requireUser } = require('../auth');
const schemas = require('../schemas');
const out = require('../serialize');

module.exports = ({ db }) => {
  const r = Router();
  r.use(requireUser);

  r.get('/', async (req, res) => {
    const f = parse(schemas.listNotifications, req.query);
    const only = f.unread === 'true' ? 'AND NOT read' : '';
    const [count, list] = await Promise.all([
      db.query(`SELECT count(*) FILTER (WHERE true ${only})::int AS total,
        count(*) FILTER (WHERE NOT read)::int AS unread FROM notifications WHERE user_id = $1`, [req.user.id]),
      db.query(`SELECT * FROM notifications WHERE user_id = $1 ${only}
        ORDER BY created_at DESC, id LIMIT $2 OFFSET $3`, [req.user.id, f.limit, (f.page - 1) * f.limit])
    ]);
    res.json({
      data: list.rows.map(out.notification),
      meta: { page: f.page, limit: f.limit, total: count.rows[0].total, unread: count.rows[0].unread }
    });
  });

  r.post('/read-all', async (req, res) => {
    await db.query('UPDATE notifications SET read = true WHERE user_id = $1 AND NOT read', [req.user.id]);
    res.status(204).end();
  });

  r.post('/:id/read', async (req, res) => {
    const { rows } = await db.query(
      'UPDATE notifications SET read = true WHERE id = $1 AND user_id = $2 RETURNING *', [req.params.id, req.user.id]);
    if (!rows[0]) throw notFound('Notification');
    res.json({ data: out.notification(rows[0]) });
  });

  return r;
};
