const nodemailer = require('nodemailer');

/** Returns send({ to, subject, text }), or null when email is not set up in production. */
function createMailer({ smtpUrl, mailFrom, production }) {
  if (smtpUrl) {
    const transport = nodemailer.createTransport(smtpUrl, { from: mailFrom });
    return (message) => transport.sendMail(message);
  }
  if (production) return null; // never print reset links in production logs
  return async ({ to, subject, text }) => console.log(`\n--- Email to ${to}: ${subject}\n${text}\n---\n`);
}

module.exports = { createMailer };
