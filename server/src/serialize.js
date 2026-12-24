const { canPost } = require('./auth');

// Everything the API returns goes through here, so private columns
// (password hashes above all) can only leave if they are listed below.
const time = (t) => (t ? new Date(t).toISOString() : null);

const user = (u) => ({
  id: u.id,
  name: u.name,
  email: u.email,
  emailVerified: !!u.email_verified_at,
  role: u.role,
  indexNumber: u.index_number,
  department: u.department,
  hall: u.hall,
  phone: u.phone,
  avatar: u.avatar,
  createdAt: time(u.created_at)
});

/** Contact phone numbers are only shown to people who are allowed to post. */
const item = (i, req) => ({
  id: i.id,
  type: i.type,
  title: i.title,
  category: i.category,
  location: i.location,
  date: i.date,
  description: i.description,
  status: i.status,
  imageUrl: i.image_version
    ? `${req.app.locals.config.publicUrl || `${req.protocol}://${req.get('host')}`}/api/v1/items/${encodeURIComponent(i.id)}/image?v=${i.image_version}`
    : i.external_image_url,
  contactName: i.contact_name,
  contactPhone: req.user && canPost(req.user, req.app.locals.config) ? i.contact_phone : null,
  userId: i.user_id,
  createdAt: time(i.created_at),
  updatedAt: time(i.updated_at)
});

const claim = (c) => ({
  id: c.id,
  itemId: c.item_id,
  claimantId: c.claimant_id,
  proofText: c.proof_text,
  status: c.status,
  adminNotes: c.admin_notes,
  createdAt: time(c.created_at),
  resolvedAt: time(c.resolved_at)
});

const notification = (n) => ({
  id: n.id,
  type: n.type,
  title: n.title,
  message: n.message,
  itemId: n.item_id,
  relatedItemId: n.related_item_id,
  read: n.read,
  createdAt: time(n.created_at)
});

module.exports = { user, item, claim, notification };
