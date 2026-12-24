const crypto = require('crypto');
const { promisify } = require('util');
const { ApiError, forbidden } = require('./errors');

const scrypt = promisify(crypto.scrypt);
const COST = { N: 32768, r: 8, p: 3, maxmem: 64 * 1024 * 1024 };

async function hashPassword(password) {
  const salt = crypto.randomBytes(16);
  const key = await scrypt(password.normalize('NFKC'), salt, 32, COST);
  return `scrypt$${COST.N}$${COST.r}$${COST.p}$${salt.toString('base64')}$${key.toString('base64')}`;
}

async function verifyPassword(password, stored) {
  const [, N, r, p, salt, key] = stored.split('$');
  const expected = Buffer.from(key, 'base64');
  const actual = await scrypt(password.normalize('NFKC'), Buffer.from(salt, 'base64'), expected.length, {
    N: +N, r: +r, p: +p, maxmem: COST.maxmem
  });
  return crypto.timingSafeEqual(actual, expected);
}

const hashToken = (token) => crypto.createHash('sha256').update(token).digest('hex');

async function createSession(db, userId, days) {
  const token = crypto.randomBytes(32).toString('base64url');
  const expiresAt = new Date(Date.now() + days * 86_400_000);
  await db.query('DELETE FROM sessions WHERE expires_at < now()');
  await db.query('INSERT INTO sessions (token_hash, user_id, expires_at) VALUES ($1, $2, $3)',
    [hashToken(token), userId, expiresAt.toISOString()]);
  return { token, expiresAt: expiresAt.toISOString() };
}

/** Sets req.user when a login token is sent. A bad token is an error, not a guest. */
function authenticate(db) {
  return async (req, res, next) => {
    const header = req.get('authorization');
    if (!header) return next();
    // Forgives common paste mistakes: a second "Bearer", or the quotes around the token.
    const token = /^(?:Bearer\s+)+"?([\w-]{43})"?,?$/i.exec(header.trim())?.[1];
    if (!token) {
      throw new ApiError(401, 'INVALID_TOKEN', 'This is not a valid token. Copy only the "token" value from the login response, without quotes.');
    }
    const { rows } = await db.query(
      `SELECT u.* FROM sessions s JOIN users u ON u.id = s.user_id
       WHERE s.token_hash = $1 AND s.expires_at > now()`, [hashToken(token)]);
    if (!rows[0]) throw new ApiError(401, 'INVALID_TOKEN', 'You have been logged out or your login has expired. Please log in again.');
    req.user = rows[0];
    req.tokenHash = hashToken(token);
    next();
  };
}

function requireUser(req, res, next) {
  if (!req.user) throw new ApiError(401, 'LOGIN_REQUIRED', 'Please log in first.');
  next();
}

/** Can this user post and claim? Only needs a verified email when verification is on. */
const canPost = (user, config) => !config.verifyEmails || !!user.email_verified_at;

function requireVerified(req, res, next) {
  if (!req.user) throw new ApiError(401, 'LOGIN_REQUIRED', 'Please log in first.');
  if (!canPost(req.user, req.app.locals.config)) {
    throw new ApiError(403, 'EMAIL_NOT_VERIFIED', 'Please verify your email first.');
  }
  next();
}

function requireAdmin(req, res, next) {
  if (!req.user) throw new ApiError(401, 'LOGIN_REQUIRED', 'Please log in first.');
  if (req.user.role !== 'admin') throw forbidden('Only admins can do this.');
  next();
}

module.exports = { hashPassword, verifyPassword, createSession, authenticate, requireUser, requireVerified, requireAdmin, canPost, hashToken };
