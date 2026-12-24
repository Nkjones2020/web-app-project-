const { loadConfig, loadEnvFile } = require('./src/config');
const { postgres, embedded, migrate } = require('./src/db');
const { ensureAdmin, seedDemo } = require('./src/setup');
const { createApp } = require('./src/app');

async function main() {
  loadEnvFile();
  const config = loadConfig();
  const db = config.databaseUrl ? postgres(config.databaseUrl) : await embedded(config.dataDir);
  await migrate(db);
  if (config.databaseUrl) await ensureAdmin(db, config.admin);
  else await seedDemo(db);

  const server = createApp({ db, config }).listen(config.port, config.host, (err) => {
    if (err) throw err;
    console.log(`FindIt API: http://localhost:${config.port}/api/v1 (${config.databaseUrl ? 'PostgreSQL' : 'local demo database'})`);
  });

  if (!config.smtpUrl) console.log(`No email account set: email verification is off${config.production ? ', and so is password reset' : ''}.`);
  if (!config.production) console.log(`Try it in your browser: http://localhost:${config.port}/docs`);

  let stopping = false;
  const stop = () => {
    if (stopping) return;
    stopping = true;
    server.close(() => db.close().finally(() => process.exit(0)));
    setTimeout(() => process.exit(1), 10_000).unref();
  };
  process.on('SIGTERM', stop);
  process.on('SIGINT', stop);
}

main().catch((err) => {
  console.error('Could not start the API:', err.message);
  process.exit(1);
});
