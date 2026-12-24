const nodemailer = require('nodemailer');

/** Returns send({ to, subject, text }). Without SMTP_URL (local only) emails are printed instead. */
function createMailer({ smtpUrl, mailFrom }) {
  if (!smtpUrl) {
    return async ({ to, subject, text }) => console.log(`\n--- Email to ${to}: ${subject}\n${text}\n---\n`);
  }
  const transport = nodemailer.createTransport({
    url: smtpUrl, connectionTimeout: 10_000, greetingTimeout: 10_000, socketTimeout: 20_000
  }, { from: mailFrom });
  return (message) => transport.sendMail(message);
}

module.exports = { createMailer };
