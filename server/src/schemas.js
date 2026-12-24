const { z } = require('zod');

const CATEGORIES = ['Phone', 'ID card', 'Calculator', 'Flash drive', 'Notebook', 'Bottle', 'Bag', 'Other'];
const LOCATIONS = [
  'Engineering Block B', 'Main Library', 'Unity Hall', 'Brunei', 'Commonwealth Hall',
  'Shuttle Bus / Stop', 'Great Hall', 'Commercial Area', 'Faculty of Art', 'Queens Hall',
  'Independence Hall', 'Africa Hall', 'College of Science', 'SMS / Medical School',
  'Casely Hayford Building', 'Sports Stadium / Field', 'Other Campus Location'
];

// Postgres text cannot hold NUL characters.
const text = (max, min = 0) => z.string().trim().min(min).max(max).refine((s) => !s.includes('\0'), 'Invalid character');
const email = z.string().trim().toLowerCase().max(254).pipe(z.email('Enter a valid email address'));
const password = z.string().min(8, 'Password must be at least 8 characters').max(128);
const phone = text(20).regex(/^[+\d\s()-]*$/, 'Enter a valid phone number');

const page = {
  page: z.coerce.number().int().min(1).max(100_000).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20)
};

const profile = {
  name: text(100, 2),
  indexNumber: text(30).optional(),
  department: text(100).optional(),
  hall: text(100).optional(),
  phone: phone.optional()
};

const itemFields = {
  title: text(120, 5),
  category: z.enum(CATEGORIES),
  location: z.enum(LOCATIONS),
  date: z.iso.date('Use the format YYYY-MM-DD')
    .refine((d) => d >= '2000-01-01', 'Date is too far in the past')
    .refine((d) => d <= new Date().toISOString().slice(0, 10), 'Date cannot be in the future'),
  contactName: text(100, 2)
};

const nonEmpty = (o) => Object.keys(o).length > 0;

module.exports = {
  CATEGORIES,
  LOCATIONS,
  signup: z.strictObject({ ...profile, email, password }),
  login: z.strictObject({ email, password: z.string().min(1).max(128) }),
  updateMe: z.strictObject(profile).partial().refine(nonEmpty, 'Send at least one field to change'),
  changePassword: z.strictObject({ currentPassword: z.string().min(1).max(128), newPassword: password }),
  forgotPassword: z.strictObject({ email }),
  resetPassword: z.strictObject({ token: z.string().min(1).max(200), newPassword: password }),
  verifyEmail: z.strictObject({ code: z.string().trim().regex(/^\d{6}$/, 'Enter the 6-digit code') }),
  createItem: z.strictObject({
    type: z.enum(['lost', 'found']),
    ...itemFields,
    description: text(2000).default(''),
    contactPhone: phone.default(''),
    image: z.string().nullish()
  }),
  updateItem: z.strictObject({
    ...itemFields,
    description: text(2000),
    contactPhone: phone,
    image: z.string().nullable()
  }).partial().refine(nonEmpty, 'Send at least one field to change'),
  listItems: z.strictObject({
    ...page,
    q: text(100).optional(),
    type: z.enum(['lost', 'found']).optional(),
    status: z.enum(['open', 'claimed', 'returned']).optional(),
    category: z.enum(CATEGORIES).optional(),
    location: z.enum(LOCATIONS).optional(),
    mine: z.enum(['true', 'false']).optional(),
    sort: z.enum(['newest', 'oldest']).default('newest')
  }),
  createClaim: z.strictObject({ itemId: text(100, 1), proofText: text(2000, 20) }),
  listClaims: z.strictObject({
    ...page,
    status: z.enum(['pending', 'approved', 'rejected']).optional(),
    itemId: text(100).optional(),
    mine: z.enum(['true', 'false']).optional()
  }),
  listNotifications: z.strictObject({ ...page, unread: z.enum(['true', 'false']).optional() }),
  resolveClaim: z.strictObject({ notes: text(1000).optional() }),
  setItemStatus: z.strictObject({ status: z.enum(['open', 'returned']) }),
  listUsers: z.strictObject({ ...page, q: text(100).optional() }),
  setRole: z.strictObject({ role: z.enum(['student', 'admin']) })
};
