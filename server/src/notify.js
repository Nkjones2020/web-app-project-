async function notify(db, { userId, type, title, message, itemId, relatedItemId = null }) {
  await db.query(
    `INSERT INTO notifications (user_id, type, title, message, item_id, related_item_id)
     VALUES ($1, $2, $3, $4, $5, $6) ON CONFLICT DO NOTHING`,
    [userId, type, title, message, itemId, relatedItemId]);
}

async function notifyAdmins(db, notification) {
  const { rows } = await db.query("SELECT id FROM users WHERE role = 'admin'");
  for (const { id } of rows) await notify(db, { ...notification, userId: id });
}

/** Tells both owners about each match. itemId is always the other person's item. */
async function notifyMatches(db, item, matches) {
  for (const { item: other, score } of matches) {
    if (other.user_id === item.user_id) continue;
    for (const [mine, theirs] of [[item, other], [other, item]]) {
      await notify(db, {
        userId: mine.user_id,
        type: 'match',
        title: 'Potential Smart Match Found!',
        message: `A ${theirs.type} item "${theirs.title}" closely matches your report "${mine.title}" (Match Score: ${score}%).`,
        itemId: theirs.id,
        relatedItemId: mine.id
      });
    }
  }
}

module.exports = { notify, notifyAdmins, notifyMatches };
