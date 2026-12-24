// Same scoring as client/src/services/matching.js:
// category 40, location 25, dates within 3 days 15, shared keywords 5 each up to 20.
const THRESHOLD = 60;

const STOP_WORDS = new Set([
  'the', 'and', 'with', 'for', 'this', 'that', 'have', 'from', 'lost', 'found',
  'item', 'items', 'please', 'help', 'near', 'inside', 'room', 'block', 'hall',
  'desk', 'seat', 'table', 'floor', 'front', 'back', 'just', 'some', 'about'
]);

const keywords = (item) => new Set(
  `${item.title} ${item.description || ''}`
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 2 && !STOP_WORDS.has(w))
);

function scoreMatch(a, b) {
  const breakdown = [];
  if (a.type === b.type) return { score: 0, breakdown };
  const add = (label, points, detail) => breakdown.push({ label, points, detail });

  if (a.category === b.category) add('Category Match', 40, a.category);
  if (a.location === b.location) add('Location Match', 25, a.location);

  const days = Math.abs(new Date(a.date) - new Date(b.date)) / 86_400_000;
  if (days <= 3) add('Date Proximity', 15, `Within ${days} day(s)`);

  const other = keywords(b);
  const shared = [...keywords(a)].filter((k) => other.has(k));
  if (shared.length) {
    add('Keyword Match', Math.min(20, shared.length * 5), `Shared keywords: ${shared.slice(0, 4).join(', ')}`);
  }
  return { score: breakdown.reduce((sum, x) => sum + x.points, 0), breakdown };
}

/** Open items of the opposite type scoring at least THRESHOLD, best first. */
async function findMatches(db, item, limit = 5) {
  // Without a category match, 60 needs location AND date, so SQL can discard the rest.
  const { rows } = await db.query(
    `SELECT i.*, to_char(i.date, 'YYYY-MM-DD') AS date, m.version AS image_version
     FROM items i LEFT JOIN item_images m ON m.item_id = i.id
     WHERE i.type <> $1 AND i.status = 'open' AND i.id <> $2
       AND (i.category = $3 OR (i.location = $4 AND abs(i.date - $5::date) <= 3))
     ORDER BY i.created_at DESC LIMIT 1000`,
    [item.type, item.id, item.category, item.location, item.date]);
  return rows
    .map((candidate) => ({ item: candidate, ...scoreMatch(item, candidate) }))
    .filter((m) => m.score >= THRESHOLD)
    .sort((x, y) => y.score - x.score)
    .slice(0, limit);
}

module.exports = { scoreMatch, findMatches };
