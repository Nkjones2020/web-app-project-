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

  return {
    production,
    databaseUrl,
    corsOrigins,
    trustProxy,
    port: Number(env.PORT) || 3001,
    // Without DATABASE_URL we run the embedded demo database, which has publicly
    // known passwords, so it must only ever be reachable from this machine.
    host: databaseUrl ? '0.0.0.0' : '127.0.0.1',
    publicUrl: (env.PUBLIC_API_URL || '').replace(/\/$/, ''),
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
