const crypto = require('crypto');
const { Router } = require('express');
const { ApiError, conflict, parse } = require('../errors');
const { hashPassword, verifyPassword, createSession, requireUser, hashToken } = require('../auth');
const schemas = require('../schemas');
const out = require('../serialize');

module.exports = ({ db, config, limits, mailer }) => {
  const r = Router();
  // Checked when the email is unknown, so response time does not reveal who has an account.
  const dummyHash = hashPassword('not-a-real-password');

  r.post('/signup', limits.signup, async (req, res) => {
    const b = parse(schemas.signup, req.body);
    const hash = await hashPassword(b.password);
    const { rows } = await db.query(
      `INSERT INTO users (name, email, password_hash, index_number, department, hall, phone)
       VALUES ($1, $2, $3, $4, $5, $6, $7) ON CONFLICT (email) DO NOTHING RETURNING *`,
      [b.name, b.email, hash, b.indexNumber ?? null, b.department ?? null, b.hall ?? null, b.phone ?? null]);
    if (!rows[0]) throw conflict('EMAIL_TAKEN', 'An account with this email already exists.');
    const session = await createSession(db, rows[0].id, config.sessionDays);
    res.status(201).json({ data: { user: out.user(rows[0]), ...session } });
  });

  r.post('/login', limits.loginIp, limits.loginAccount, async (req, res) => {
    const b = parse(schemas.login, req.body);
    const { rows } = await db.query('SELECT * FROM users WHERE email = $1', [b.email]);
    const ok = await verifyPassword(b.password, rows[0]?.password_hash ?? await dummyHash);
    if (!ok || !rows[0]) throw new ApiError(401, 'BAD_CREDENTIALS', 'Wrong email or password.');
    const session = await createSession(db, rows[0].id, config.sessionDays);
    res.json({ data: { user: out.user(rows[0]), ...session } });
  });

  r.post('/logout', requireUser, async (req, res) => {
    await db.query('DELETE FROM sessions WHERE token_hash = $1', [req.tokenHash]);
    res.status(204).end();
  });

  r.get('/me', requireUser, (req, res) => res.json({ data: out.user(req.user) }));

  r.patch('/me', requireUser, async (req, res) => {
    const b = parse(schemas.updateMe, req.body);
    const { rows } = await db.query(
      `UPDATE users SET name = coalesce($2, name), index_number = coalesce($3, index_number),
         department = coalesce($4, department), hall = coalesce($5, hall), phone = coalesce($6, phone)
       WHERE id = $1 RETURNING *`,
      [req.user.id, b.name ?? null, b.indexNumber ?? null, b.department ?? null, b.hall ?? null, b.phone ?? null]);
    res.json({ data: out.user(rows[0]) });
  });

  // Also logs out every other device.
  r.post('/change-password', requireUser, limits.changePassword, async (req, res) => {
    const b = parse(schemas.changePassword, req.body);
    if (!await verifyPassword(b.currentPassword, req.user.password_hash)) {
      throw new ApiError(403, 'BAD_CREDENTIALS', 'Your current password is wrong.');
    }
    const hash = await hashPassword(b.newPassword);
    await db.tx(async (t) => {
      await t.query('UPDATE users SET password_hash = $2 WHERE id = $1', [req.user.id, hash]);
      await t.query('DELETE FROM sessions WHERE user_id = $1 AND token_hash <> $2', [req.user.id, req.tokenHash]);
      await t.query('DELETE FROM password_resets WHERE user_id = $1', [req.user.id]);
    });
    res.status(204).end();
  });

  async function sendReset(email) {
    const token = crypto.randomBytes(32).toString('base64url');
    // At most one email a minute per account, wherever the requests come from.
    const { rows } = await db.query(
      `INSERT INTO password_resets (user_id, token_hash, expires_at)
       SELECT id, $2, now() + interval '30 minutes' FROM users WHERE email = $1
       ON CONFLICT (user_id) DO UPDATE SET token_hash = excluded.token_hash,
         expires_at = excluded.expires_at, created_at = now()
       WHERE password_resets.created_at < now() - interval '1 minute'
       RETURNING user_id`, [email, hashToken(token)]);
    if (!rows[0]) return;
    const link = new URL(config.resetUrl);
    link.searchParams.set('token', token);
    await mailer({
      to: email,
      subject: 'Reset your KNUST FindIt password',
      text: `Open this link to choose a new password:\n\n${link}\n\nIt works once and expires in 30 minutes. If you did not ask for this, ignore this email.`
    });
  }

  r.post('/forgot-password', limits.forgotIp, limits.forgotAccount, async (req, res) => {
    const { email } = parse(schemas.forgotPassword, req.body);
    if (!mailer) throw new ApiError(503, 'EMAIL_NOT_CONFIGURED', 'Password reset is not available right now.');
    // Not awaited: the reply must be identical whether or not the account exists.
    sendReset(email).catch((err) => console.error('Could not send a password reset email:', err.message));
    res.status(202).json({ data: { message: 'If that email has an account, a reset link is on its way.' } });
  });

  r.post('/reset-password', limits.resetPassword, async (req, res) => {
    const b = parse(schemas.resetPassword, req.body);
    const hash = await hashPassword(b.newPassword);
    await db.tx(async (t) => {
      const { rows } = await t.query(
        'DELETE FROM password_resets WHERE token_hash = $1 AND expires_at > now() RETURNING user_id', [hashToken(b.token)]);
      if (!rows[0]) throw new ApiError(400, 'BAD_RESET_TOKEN', 'This reset link is invalid or has expired. Please request a new one.');
      await t.query('UPDATE users SET password_hash = $2 WHERE id = $1', [rows[0].user_id, hash]);
      await t.query('DELETE FROM sessions WHERE user_id = $1', [rows[0].user_id]);
    });
    res.status(204).end();
  });

  return r;
};
