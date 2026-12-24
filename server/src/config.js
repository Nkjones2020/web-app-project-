const path = require('path');
const fs = require('fs');

function loadConfig(env = process.env) {
  const production = env.NODE_ENV === 'production';
  const databaseUrl = env.DATABASE_URL || '';
  const corsOrigins = (env.CORS_ORIGINS || (production ? '' : 'http://localhost:5173'))
    .split(',')
    .map((o) => o.trim().replace(/\/$/, ''))
    .filter(Boolean);

  if (production) {
    const missing = [];
    if (!databaseUrl) missing.push('DATABASE_URL');
    if (!corsOrigins.length) missing.push('CORS_ORIGINS');
    if (missing.length) throw new Error(`Missing required settings: ${missing.join(', ')}`);
  }
  if (corsOrigins.includes('*')) throw new Error('CORS_ORIGINS must list exact sites, not *');

  const trustProxy = Number(env.TRUST_PROXY || 0);
  if (!Number.isInteger(trustProxy) || trustProxy < 0) {
    throw new Error('TRUST_PROXY must be the number of proxies in front of the API (0, 1, ...)');
  }

  const smtpUrl = env.SMTP_URL || '';
  const mailFrom = env.MAIL_FROM || '';
  const publicUrl = (env.PUBLIC_API_URL || '').replace(/\/$/, '');
  const port = Number(env.PORT) || 3001;
  if (smtpUrl && !mailFrom) throw new Error('MAIL_FROM is required when SMTP_URL is set');
  // Built from settings, never from the request, so nobody can point a reset email at their own site.
  if (production && smtpUrl && !publicUrl && !env.RESET_PASSWORD_URL) {
    throw new Error('Set PUBLIC_API_URL (or RESET_PASSWORD_URL) so reset emails can link to the right place');
  }

  return {
    production,
    smtpUrl,
    mailFrom,
    // Both follow the email account: without SMTP_URL nobody could receive a code or a link.
    // Accounts made while this is off will be asked to verify once it is on.
    verifyEmails: !!smtpUrl,
    passwordReset: !!smtpUrl || !production, // locally the link is printed in the terminal
    resetUrl: env.RESET_PASSWORD_URL || `${publicUrl || `http://localhost:${port}`}/reset-password`,
    databaseUrl,
    corsOrigins,
    trustProxy,
    port,
    // Without DATABASE_URL we run the embedded demo database, which has publicly
    // known passwords, so it must only ever be reachable from this machine.
    host: databaseUrl ? '0.0.0.0' : '127.0.0.1',
    publicUrl,
    dataDir: path.join(__dirname, '..', '.data'),
    sessionDays: 7,
    rateLimits: true,
    admin: {
      email: (env.ADMIN_EMAIL || '').trim().toLowerCase(),
      password: env.ADMIN_PASSWORD || '',
      name: env.ADMIN_NAME || 'FindIt Admin'
    }
  };
}

function loadEnvFile() {
  const file = path.join(__dirname, '..', '.env');
  if (fs.existsSync(file)) process.loadEnvFile(file);
}

module.exports = { loadConfig, loadEnvFile };
