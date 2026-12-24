const { z } = require('zod');
const schemas = require('./schemas');

// Request bodies and filters come from the same schemas that validate requests,
// so this page cannot drift away from what the API really accepts.
const toJson = (schema) => {
  const { $schema, ...rest } = z.toJSONSchema(schema, { io: 'input' });
  return rest;
};
const ref = (name) => ({ $ref: `#/components/schemas/${name}` });
const json = (schema) => ({ content: { 'application/json': { schema } } });
const obj = (properties) => ({ type: 'object', properties });
const list = (items) => ({ type: 'array', items });
const str = { type: 'string' };
const int = { type: 'integer' };
const time = { type: 'string', format: 'date-time' };
const nullable = (type, extra = {}) => ({ type: [type, 'null'], ...extra });

const data = (schema, extra = {}) => obj({ data: schema, ...extra });
const paged = (schema, extra = {}) => data(list(schema), { meta: obj({ page: int, limit: int, total: int, ...extra }) });

const ERRORS = {
  400: 'Invalid input', 401: 'Login required, expired or wrong', 403: 'Not allowed', 404: 'Not found',
  409: 'Not possible in the current state', 429: 'Too many attempts', 502: 'The email could not be sent', 503: 'Email is not set up'
};

/** access: 'anyone' | 'user' | 'admin' */
function op(tag, access, summary, { body, example, query, returns, status = 200, errors = [], description, bodyOptional } = {}) {
  const codes = new Set([...errors, ...(body || query ? [400] : []),
    ...(access !== 'anyone' ? [401] : []), ...(access === 'admin' ? [403] : [])]);
  const o = {
    tags: [tag],
    summary: { anyone: '', user: '[Login] ', admin: '[Admin] ' }[access] + summary,
    responses: { [status]: { description: 'Success', ...(returns ? json(returns) : {}) } }
  };
  if (description) o.description = description;
  if (access !== 'anyone') o.security = [{ token: [] }];
  if (body) {
    o.requestBody = { required: !bodyOptional, content: { 'application/json': { schema: toJson(body), ...(example ? { example } : {}) } } };
  }
  if (query) {
    const s = toJson(query);
    o.parameters = Object.entries(s.properties).map(([name, schema]) => ({ name, in: 'query', schema }));
  }
  for (const code of [...codes].sort()) o.responses[code] = { description: ERRORS[code], ...json(ref('Error')) };
  return o;
}

const withId = (methods) => ({
  parameters: [{ name: 'id', in: 'path', required: true, schema: str }], ...methods
});

const session = data(obj({ user: ref('User'), token: str, expiresAt: time }));
const match = obj({ score: int, breakdown: list(obj({ label: str, points: int, detail: str })), item: ref('Item') });
const itemExample = {
  type: 'found', title: 'Black Casio calculator', category: 'Calculator', location: 'Main Library',
  date: '2026-11-10', description: 'Found on the second floor', contactName: 'Ama Owusu', contactPhone: '0240000000'
};

module.exports = {
  openapi: '3.1.0',
  info: {
    title: 'KNUST FindIt API',
    version: '1.0.0',
    description: [
      '**How to test here**',
      '1. Open `POST /auth/login`, click **Try it out**, then **Execute**.',
      '2. Copy the `token` from the response.',
      '3. Click **Authorize** at the top, paste it, and click **Authorize**.',
      '',
      'Endpoints marked [Login] and [Admin] now work, depending on the account you used.'
    ].join('\n')
  },
  servers: [{ url: '/api/v1' }],
  tags: ['Accounts', 'Items', 'Claims', 'Notifications', 'Admin'].map((name) => ({ name })),
  paths: {
    '/auth/signup': { post: op('Accounts', 'anyone', 'Create a student account', {
      body: schemas.signup, status: 201, returns: session, errors: [409, 429],
      example: { name: 'Test Student', email: 'test@st.knust.edu.gh', password: 'choose-a-password', hall: 'Unity Hall' } }) },
    '/auth/login': { post: op('Accounts', 'anyone', 'Log in and get a token', {
      body: schemas.login, returns: session, errors: [401, 429], example: { email: 'you@st.knust.edu.gh', password: 'your-password' } }) },
    '/auth/logout': { post: op('Accounts', 'user', 'Log out', { status: 204 }) },
    '/auth/me': {
      get: op('Accounts', 'user', 'Get my profile', { returns: data(ref('User')) }),
      patch: op('Accounts', 'user', 'Edit my profile', { body: schemas.updateMe, returns: data(ref('User')), example: { hall: 'Africa Hall' } })
    },
    '/auth/change-password': { post: op('Accounts', 'user', 'Change my password', {
      body: schemas.changePassword, status: 204, errors: [403, 429], description: 'Logs out all other devices.' }) },
    '/auth/verify-email': { post: op('Accounts', 'user', 'Verify my email with the 6-digit code', {
      body: schemas.verifyEmail, returns: data(ref('User')), errors: [429], example: { code: '123456' },
      description: 'Only used when the API has an email account (`SMTP_URL`). Signup then emails a code, needed before posting or claiming.' }) },
    '/auth/resend-code': { post: op('Accounts', 'user', 'Send me a new code', { returns: data(obj({ message: str })), errors: [409, 429, 502] }) },
    '/auth/forgot-password': { post: op('Accounts', 'anyone', 'Email me a password reset link', {
      body: schemas.forgotPassword, status: 202, returns: data(obj({ message: str })), errors: [429, 503],
      description: 'The reply is the same whether or not the account exists. Locally, the link is printed in the server terminal.' }) },
    '/auth/reset-password': { post: op('Accounts', 'anyone', 'Set a new password with the emailed token', {
      body: schemas.resetPassword, status: 204, errors: [429], description: 'The token works once, for 30 minutes. Logs out all devices.' }) },

    '/options': { get: op('Items', 'anyone', 'Categories and locations for dropdowns', {
      returns: data(obj({ categories: list(str), locations: list(str), passwordReset: { type: 'boolean' } })) }) },
    '/items': {
      get: op('Items', 'anyone', 'Browse and search items', { query: schemas.listItems, returns: paged(ref('Item')), errors: [401] }),
      post: op('Items', 'user', 'Report a lost or found item', {
        body: schemas.createItem, example: itemExample, status: 201, returns: data(ref('Item'), { matches: list(match) }), errors: [403],
        description: '`image` is an optional JPEG, PNG or WebP photo as a base64 data URL, up to 500 KB.' })
    },
    '/items/{id}': withId({
      get: op('Items', 'anyone', 'Get one item', { returns: data(ref('Item')), errors: [404] }),
      patch: op('Items', 'user', 'Edit my item', {
        body: schemas.updateItem, example: { title: 'Black Casio fx-991 calculator' }, returns: data(ref('Item')), errors: [403, 404, 409],
        description: 'Send only the fields to change. Admins can edit any item.' }),
      delete: op('Items', 'user', 'Delete my item', { status: 204, errors: [403, 404, 409], description: 'Admins can delete any item.' })
    }),
    '/items/{id}/image': withId({ get: { ...op('Items', 'anyone', 'Get the photo', { errors: [404] }),
      responses: { 200: { description: 'The photo', content: { 'image/*': { schema: { type: 'string', format: 'binary' } } } },
        404: { description: ERRORS[404], ...json(ref('Error')) } } } }),
    '/items/{id}/matches': withId({ get: op('Items', 'anyone', 'Smart matches for an item', { returns: data(list(match)), errors: [404] }) }),

    '/claims': {
      get: op('Claims', 'user', 'List my claims (admins: all claims)', { query: schemas.listClaims, returns: paged(ref('Claim')) }),
      post: op('Claims', 'user', 'Claim a found item', {
        body: schemas.createClaim, status: 201, returns: data(ref('Claim')), errors: [403, 404, 409],
        example: { itemId: 'paste-an-item-id', proofText: 'It has my initials scratched under the stand clip.' } })
    },
    '/claims/{id}': withId({ get: op('Claims', 'user', 'Get one claim', { returns: data(ref('Claim')), errors: [404] }) }),

    '/notifications': { get: op('Notifications', 'user', 'List my notifications', {
      query: schemas.listNotifications, returns: paged(ref('Notification'), { unread: int }) }) },
    '/notifications/{id}/read': withId({ post: op('Notifications', 'user', 'Mark one as read', { returns: data(ref('Notification')), errors: [404] }) }),
    '/notifications/read-all': { post: op('Notifications', 'user', 'Mark all as read', { status: 204 }) },

    '/admin/stats': { get: op('Admin', 'admin', 'Dashboard counts', {
      returns: data(obj({ openItems: int, claimedItems: int, returnedItems: int, pendingClaims: int, users: int })) }) },
    '/admin/claims/{id}/approve': withId({ post: op('Admin', 'admin', 'Approve a claim', {
      body: schemas.resolveClaim, bodyOptional: true, example: { notes: 'Collect at the main security post.' }, returns: data(ref('Claim')), errors: [404, 409],
      description: 'Marks the item as claimed, rejects other claims on it and notifies everyone.' }) }),
    '/admin/claims/{id}/reject': withId({ post: op('Admin', 'admin', 'Reject a claim', {
      body: schemas.resolveClaim, bodyOptional: true, example: { notes: 'Proof did not match.' }, returns: data(ref('Claim')), errors: [404, 409] }) }),
    '/admin/items/{id}/status': withId({ patch: op('Admin', 'admin', 'Mark an item returned, or reopen it', {
      body: schemas.setItemStatus, returns: data(ref('Item')), errors: [404, 409], example: { status: 'returned' } }) }),
    '/admin/users': { get: op('Admin', 'admin', 'List and search users', { query: schemas.listUsers, returns: paged(ref('User')) }) },
    '/admin/users/{id}/role': withId({ patch: op('Admin', 'admin', 'Make a user an admin or a student', {
      body: schemas.setRole, returns: data(ref('User')), errors: [404, 409], example: { role: 'admin' } }) })
  },
  components: {
    securitySchemes: { token: { type: 'http', scheme: 'bearer', description: 'The token from POST /auth/login' } },
    schemas: {
      Error: obj({ error: obj({ code: str, message: str, details: list(obj({ field: nullable('string'), message: str })) }) }),
      User: obj({
        id: str, name: str, email: str, emailVerified: { type: 'boolean' },
        canPost: { type: 'boolean', description: 'Only on your own account. false means the email must be verified first' }, role: { enum: ['student', 'admin'] }, indexNumber: nullable('string'),
        department: nullable('string'), hall: nullable('string'), phone: nullable('string'), avatar: nullable('string'), createdAt: time
      }),
      Item: obj({
        id: str, type: { enum: ['lost', 'found'] }, title: str, category: { enum: schemas.CATEGORIES }, location: { enum: schemas.LOCATIONS },
        date: { type: 'string', format: 'date' }, description: str, status: { enum: ['open', 'claimed', 'returned'] },
        imageUrl: nullable('string'), contactName: str,
        contactPhone: nullable('string', { description: 'null unless you are logged in (and verified, when verification is on)' }),
        userId: str, createdAt: time, updatedAt: time
      }),
      Claim: obj({
        id: str, itemId: str, claimantId: str, proofText: str, status: { enum: ['pending', 'approved', 'rejected'] }, adminNotes: str,
        createdAt: time, resolvedAt: nullable('string', { format: 'date-time' }), item: ref('Item'),
        claimant: { ...ref('User'), description: 'Only included for admins' }
      }),
      Notification: obj({
        id: str, type: { enum: ['claim', 'match', 'system'] }, title: str, message: str, itemId: nullable('string'),
        relatedItemId: nullable('string'), read: { type: 'boolean' }, createdAt: time
      })
    }
  }
};
