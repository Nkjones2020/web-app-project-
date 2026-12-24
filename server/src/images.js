const crypto = require('crypto');
const { ApiError } = require('./errors');

const MAX_BYTES = 500 * 1024;
const bad = (message) => new ApiError(400, 'VALIDATION_ERROR', 'Some fields are missing or invalid.', [{ field: 'image', message }]);

/** Decides the type from the file's own bytes, never from what the sender claims. */
function sniff(b) {
  if (b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'image/jpeg';
  if (b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'image/png';
  if (b.toString('latin1', 0, 4) === 'RIFF' && b.toString('latin1', 8, 12) === 'WEBP') return 'image/webp';
  return null;
}

function decodeImage(dataUrl) {
  const match = /^data:image\/(?:jpeg|png|webp);base64,/.exec(dataUrl);
  if (!match) throw bad('Send a JPEG, PNG or WebP photo as a base64 data URL');
  const bytes = Buffer.from(dataUrl.slice(match[0].length), 'base64');
  if (bytes.length > MAX_BYTES) throw bad('Photo must be 500 KB or smaller');
  const mime = sniff(bytes);
  if (!mime) throw bad('This file is not a valid JPEG, PNG or WebP photo');
  return { bytes, mime, version: crypto.createHash('sha256').update(bytes).digest('hex').slice(0, 12) };
}

module.exports = { decodeImage };
