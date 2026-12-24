// Checks the SMTP settings in .env: npm run test-email -- you@example.com
const { loadConfig, loadEnvFile } = require('../src/config');
const { createMailer } = require('../src/mailer');

async function main() {
  const to = process.argv[2];
  if (!to) throw new Error('Add an address to send to: npm run test-email -- you@example.com');
  loadEnvFile();
  const config = loadConfig();
  if (!config.smtpUrl) throw new Error('SMTP_URL is not set in server/.env');
  await createMailer(config)({ to, subject: 'FindIt email test', text: 'Email is working. You can now use password reset and email verification.' });
  console.log(`Sent to ${to}. Check the inbox, and the spam folder.`);
}

main().catch((err) => {
  console.error('Email failed:', err.message);
  process.exit(1);
});
