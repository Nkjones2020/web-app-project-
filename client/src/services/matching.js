/**
 * KNUST FindIt - Smart Item Matching Engine
 *
 * Scoring signals:
 * - Same category: 40 points
 * - Same location: 25 points
 * - Dates within 3 days: 15 points
 * - Shared keywords in title and description (ignoring stop words): up to 20 points
 * Threshold: 60+ points indicates a strong match.
 */

const STOP_WORDS = new Set([
  'the', 'and', 'with', 'for', 'this', 'that', 'have', 'from', 'lost', 'found',
  'item', 'items', 'please', 'help', 'near', 'inside', 'room', 'block', 'hall',
  'desk', 'seat', 'table', 'floor', 'front', 'back', 'just', 'some', 'about'
]);

function extractKeywords(text) {
  if (!text) return new Set();
  const tokens = text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 2 && !STOP_WORDS.has(w));
  return new Set(tokens);
}

export function calculateMatchScore(itemA, itemB) {
  if (!itemA || !itemB) return { score: 0, details: [] };

  // Matching must be between opposite types: one lost, one found
  if (itemA.type === itemB.type) {
    return { score: 0, details: ['Same item type (cannot match lost with lost)'] };
  }

  let score = 0;
  const breakdown = [];

  // 1. Same category: 40 points
  if (itemA.category && itemB.category && itemA.category.toLowerCase() === itemB.category.toLowerCase()) {
    score += 40;
    breakdown.push({ label: 'Category Match', points: 40, detail: itemA.category });
  }

  // 2. Same location: 25 points
  if (itemA.location && itemB.location && itemA.location.toLowerCase() === itemB.location.toLowerCase()) {
    score += 25;
    breakdown.push({ label: 'Location Match', points: 25, detail: itemA.location });
  }

  // 3. Dates within 3 days: 15 points
  if (itemA.date && itemB.date) {
    const dateA = new Date(itemA.date);
    const dateB = new Date(itemB.date);
    const diffTime = Math.abs(dateA.getTime() - dateB.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    if (diffDays <= 3) {
      score += 15;
      breakdown.push({ label: 'Date Proximity', points: 15, detail: `Within ${diffDays} day(s)` });
    }
  }

  // 4. Shared keywords in title and description: up to 20 points
  const keywordsA = new Set([
    ...extractKeywords(itemA.title),
    ...extractKeywords(itemA.description)
  ]);
  const keywordsB = new Set([
    ...extractKeywords(itemB.title),
    ...extractKeywords(itemB.description)
  ]);

  const shared = [];
  keywordsA.forEach((k) => {
    if (keywordsB.has(k)) {
      shared.push(k);
    }
  });

  if (shared.length > 0) {
    // 5 points per shared keyword up to 20 points
    const keywordPoints = Math.min(20, shared.length * 5);
    score += keywordPoints;
    breakdown.push({
      label: 'Keyword Match',
      points: keywordPoints,
      detail: `Shared keywords: ${shared.slice(0, 4).join(', ')}`
    });
  }

  return {
    score,
    isMatch: score >= 60,
    breakdown
  };
}

/**
 * Finds all potential matches for a target item against a candidate list
 */
export function findMatchesForItem(targetItem, candidateItems, minScore = 60) {
  if (!targetItem || !Array.isArray(candidateItems)) return [];

  const oppositeType = targetItem.type === 'lost' ? 'found' : 'lost';

  const matches = candidateItems
    .filter((item) => item.id !== targetItem.id && item.type === oppositeType && item.status === 'open')
    .map((candidate) => {
      const matchResult = calculateMatchScore(targetItem, candidate);
      return {
        item: candidate,
        ...matchResult
      };
    })
    .filter((result) => result.score >= minScore)
    .sort((a, b) => b.score - a.score);

  return matches;
}

