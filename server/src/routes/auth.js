const crypto = require('crypto');
const { Router } = require('express');
const { ApiError, conflict, parse } = require('../errors');
const { hashPassword, verifyPassword, createSession, requireUser, canPost, hashToken } = require('../auth');
const schemas = require('../schemas');
const out = require('../serialize');

module.exports = ({ db, config, limits, mailer }) => {
  const r = Router();
  // Checked when the email is unknown, so response time does not reveal who has an account.
  const dummyHash = hashPassword('not-a-real-password');

  const me = (u) => ({ ...out.user(u), canPost: canPost(u, config) });
  const hashCode = (userId, code) => hashToken(`${userId}:${code}`);

  /** Returns false if a code was already sent in the last minute. */
  async function sendCode(user) {
    const code = String(crypto.randomInt(1_000_000)).padStart(6, '0');
    const { rows } = await db.query(
      `INSERT INTO email_codes (user_id, code_hash, expires_at) VALUES ($1, $2, now() + interval '30 minutes')
       ON CONFLICT (user_id) DO UPDATE SET code_hash = excluded.code_hash, attempts = 0,
         expires_at = excluded.expires_at, created_at = now()
       WHERE email_codes.created_at < now() - interval '1 minute' RETURNING user_id`,
      [user.id, hashCode(user.id, code)]);
    if (!rows[0]) return false;
    await mailer({
      to: user.email,
      subject: `${code} is your KNUST FindIt code`,
      text: `Your verification code is ${code}\n\nType it on the FindIt website within 30 minutes. If you did not create a FindIt account, ignore this email and do not share the code.`
    });
    return true;
  }

  r.post('/signup', limits.signup, async (req, res) => {
    const b = parse(schemas.signup, req.body);
    const hash = await hashPassword(b.password);
    const { rows } = await db.query(
      `INSERT INTO users (name, email, password_hash, index_number, department, hall, phone)
       VALUES ($1, $2, $3, $4, $5, $6, $7) ON CONFLICT (email) DO NOTHING RETURNING *`,
      [b.name, b.email, hash, b.indexNumber ?? null, b.department ?? null, b.hall ?? null, b.phone ?? null]);
    if (!rows[0]) throw conflict('EMAIL_TAKEN', 'An account with this email already exists.');
    // Not awaited: signup still works if email is slow, and the code can be sent again.
    if (config.verifyEmails) {
      sendCode(rows[0]).catch((err) => console.error('Could not send a verification email:', err.message));
    }
    const session = await createSession(db, rows[0].id, config.sessionDays);
    res.status(201).json({ data: { user: me(rows[0]), ...session } });
  });

  r.post('/login', limits.loginIp, limits.loginAccount, async (req, res) => {
    const b = parse(schemas.login, req.body);
    const { rows } = await db.query('SELECT * FROM users WHERE email = $1', [b.email]);
    const ok = await verifyPassword(b.password, rows[0]?.password_hash ?? await dummyHash);
    if (!ok || !rows[0]) throw new ApiError(401, 'BAD_CREDENTIALS', 'Wrong email or password.');
    const session = await createSession(db, rows[0].id, config.sessionDays);
    res.json({ data: { user: me(rows[0]), ...session } });
  });

  r.post('/logout', requireUser, async (req, res) => {
    await db.query('DELETE FROM sessions WHERE token_hash = $1', [req.tokenHash]);
    res.status(204).end();
  });

  r.get('/me', requireUser, (req, res) => res.json({ data: me(req.user) }));

  r.patch('/me', requireUser, async (req, res) => {
    const b = parse(schemas.updateMe, req.body);
    const { rows } = await db.query(
      `UPDATE users SET name = coalesce($2, name), index_number = coalesce($3, index_number),
         department = coalesce($4, department), hall = coalesce($5, hall), phone = coalesce($6, phone)
       WHERE id = $1 RETURNING *`,
      [req.user.id, b.name ?? null, b.indexNumber ?? null, b.department ?? null, b.hall ?? null, b.phone ?? null]);
    res.json({ data: me(rows[0]) });
  });

  r.post('/verify-email', requireUser, limits.verifyEmail, async (req, res) => {
    const { code } = parse(schemas.verifyEmail, req.body);
    if (req.user.email_verified_at) return res.json({ data: me(req.user) });
    const { rows } = await db.query(
      `UPDATE email_codes SET attempts = attempts + 1
       WHERE user_id = $1 AND expires_at > now() AND attempts < 5 RETURNING code_hash`, [req.user.id]);
    if (!rows[0]) throw new ApiError(400, 'CODE_EXPIRED', 'This code has expired or was tried too many times. Please request a new one.');
    if (rows[0].code_hash !== hashCode(req.user.id, code)) throw new ApiError(400, 'WRONG_CODE', 'That code is not right. Please check it and try again.');
    const { rows: users } = await db.query('UPDATE users SET email_verified_at = now() WHERE id = $1 RETURNING *', [req.user.id]);
    await db.query('DELETE FROM email_codes WHERE user_id = $1', [req.user.id]);
    res.json({ data: me(users[0]) });
  });

  r.post('/resend-code', requireUser, limits.sendCode, async (req, res) => {
    if (canPost(req.user, config)) throw conflict('NOT_NEEDED', 'Your account does not need verifying.');
    let sent;
    try {
      sent = await sendCode(req.user);
    } catch (err) {
      console.error('Could not send a verification email:', err.message);
      await db.query('DELETE FROM email_codes WHERE user_id = $1', [req.user.id]);
      throw new ApiError(502, 'EMAIL_FAILED', 'The email could not be sent. Please try again soon.');
    }
    if (!sent) throw new ApiError(429, 'TOO_MANY_REQUESTS', 'A code was just sent. Please wait a minute before asking for another.');
    res.json({ data: { message: 'A new code is on its way.' } });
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
    if (!config.passwordReset) throw new ApiError(503, 'EMAIL_NOT_CONFIGURED', 'Password reset is not available yet. Please contact an admin.');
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
      // Opening the emailed link also proves the address is theirs.
      await t.query('UPDATE users SET password_hash = $2, email_verified_at = coalesce(email_verified_at, now()) WHERE id = $1', [rows[0].user_id, hash]);
      await t.query('DELETE FROM sessions WHERE user_id = $1', [rows[0].user_id]);
    });
    res.status(204).end();
  });

  return r;
};
