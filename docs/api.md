# FindIt API – guide for the frontend team

Base address: `http://localhost:3001/api/v1` locally. When deployed, use your API host's address + `/api/v1`.
With `npm run dev`, the Vite dev server also forwards `/api/v1/...` to the API, so `fetch('/api/v1/items')` works locally.

**Try every endpoint in your browser at `http://localhost:3001/docs`** (Swagger). Log in there with `POST /auth/login`, copy the `token`, click **Authorize** and paste it. The raw OpenAPI file is at `/openapi.json`.

## The basics

- Send and receive JSON (`Content-Type: application/json`).
- Success with one thing: `{ "data": { ... } }`
- Success with a list: `{ "data": [ ... ], "meta": { "page": 1, "limit": 20, "total": 57 } }`
- `204` means it worked and there is no body, so don't call `res.json()`.
- Every error looks like this. Show `message` to the user, use `code` in your logic:

```json
{ "error": { "code": "VALIDATION_ERROR", "message": "Some fields are missing or invalid.",
  "details": [{ "field": "title", "message": "Too small: expected string to have >=5 characters" }] } }
```

| Status | Meaning |
|---|---|
| 400 | Bad input. `details` lists each field. Unknown fields are also rejected. |
| 401 | Not logged in, login expired (`INVALID_TOKEN`), or wrong login (`BAD_CREDENTIALS`) |
| 403 | Logged in, but not allowed |
| 404 | Not found |
| 409 | Not possible right now, e.g. `EMAIL_TAKEN`, `ITEM_NOT_OPEN`, `ALREADY_CLAIMED` |
| 413 | Request too large |
| 429 | Too many attempts; wait and retry |
| 502 | `EMAIL_FAILED`: the email could not be sent |
| 503 | `EMAIL_NOT_CONFIGURED`: no email account, so no password reset. `GET /options` has `passwordReset: false`, so hide the link |

## Logging in

Signup and login return a `token`. Send it with every request that needs a login:

```
Authorization: Bearer <token>
```

It lasts 7 days (`expiresAt`). On a `401 INVALID_TOKEN`, delete the saved token and show the login page.
User text such as titles and names is returned exactly as typed, so always escape it when building HTML (React does this for you).

### Example helper

```js
const API = import.meta.env.VITE_API_URL || '/api/v1';

export async function request(path, { method = 'GET', body } = {}) {
  const token = localStorage.getItem('findit_token');
  const res = await fetch(API + path, {
    method,
    headers: {
      ...(body && { 'Content-Type': 'application/json' }),
      ...(token && { Authorization: `Bearer ${token}` })
    },
    body: body && JSON.stringify(body)
  });
  if (res.status === 204) return null;
  const json = await res.json();
  if (!res.ok) {
    if (json.error.code === 'INVALID_TOKEN') localStorage.removeItem('findit_token');
    throw Object.assign(new Error(json.error.message), json.error);
  }
  return json;
}

const { data } = await request('/auth/login', { method: 'POST', body: { email, password } });
localStorage.setItem('findit_token', data.token);
```

## Endpoints

Access: 🌍 anyone · 👤 logged in · 🛡️ admin only

### Accounts

| | Endpoint | Body | Returns |
|---|---|---|---|
| 🌍 | `POST /auth/signup` | `name`, `email`, `password` (8+), optional `indexNumber`, `department`, `hall`, `phone` | `201` `{ user, token, expiresAt }` |
| 🌍 | `POST /auth/login` | `email`, `password` | `{ user, token, expiresAt }` |
| 🌍 | `POST /auth/forgot-password` | `email` | `202`, always the same reply. Emails a link that works once, for 30 minutes |
| 🌍 | `POST /auth/reset-password` | `token`, `newPassword` | `204`; logs out every device |
| 👤 | `POST /auth/verify-email` | `code` | user. The 6-digit code is emailed at signup and lasts 30 minutes |
| 👤 | `POST /auth/resend-code` | – | `{ message }`, at most once a minute |
| 👤 | `POST /auth/logout` | – | `204` |
| 👤 | `GET /auth/me` | – | user |
| 👤 | `PATCH /auth/me` | any of `name`, `indexNumber`, `department`, `hall`, `phone` | user |
| 👤 | `POST /auth/change-password` | `currentPassword`, `newPassword` | `204`; logs out other devices |

**Email verification is off** until the API has an email account (`SMTP_URL`), then it turns on by itself. Check `canPost` on the logged-in user: when it is `false`, send them to the verify page. Posting and claiming would return `403 EMAIL_NOT_VERIFIED`.

**Password reset:** you only need a "Forgot password?" form that calls `forgot-password`. The emailed link opens a simple page included with the API.
To use your own page, set `RESET_PASSWORD_URL` on the server; it opens with `?token=...`, which you send to `reset-password`.
Locally no email is sent: the link is printed in the server's terminal.

Don't send `role` at signup. New accounts are always students.

### Items

| | Endpoint | Notes |
|---|---|---|
| 🌍 | `GET /options` | `{ categories, locations }` for dropdowns |
| 🌍 | `GET /items` | See filters below |
| 🌍 | `GET /items/:id` | |
| 🌍 | `GET /items/:id/matches` | `[{ score, breakdown, item }]`, best first |
| 👤 | `POST /items` | Returns `201` `{ data: item, matches: [...] }` |
| 👤 | `PATCH /items/:id` | Owner (while `open`) or admin. Send only what changed. `type` can't change. |
| 👤 | `DELETE /items/:id` | `204`. Owner (while `open`, with no pending claim) or admin |

Filters: `q`, `type` (`lost`/`found`), `status` (`open`/`claimed`/`returned`), `category`, `location`,
`mine=true` (needs login), `sort` (`newest`/`oldest`), `page`, `limit` (max 100). Leave a filter out instead of sending `all`.

```
GET /items?type=found&status=open&category=Calculator&q=casio&page=1
```

Creating an item:

```json
{
  "type": "found",
  "title": "Black Casio calculator",
  "category": "Calculator",
  "location": "Main Library",
  "date": "2026-11-10",
  "description": "Found on the second floor",
  "contactName": "Ama Owusu",
  "contactPhone": "0240000000",
  "image": "data:image/jpeg;base64,..."
}
```

- `description`, `contactPhone` and `image` are optional.
- `image` is what `compressImage()` already produces: JPEG, PNG or WebP, up to 500 KB. In a `PATCH`, `null` removes it.
- Responses have `imageUrl` instead, ready for `<img src>`. It is `null` when there is no photo, so show a placeholder.
- `contactPhone` is `null` unless the viewer is logged in (and verified, when verification is on).
- Matching and its notifications happen on the server.

### Claims

| | Endpoint | Notes |
|---|---|---|
| 👤 | `POST /claims` | `itemId`, `proofText` (20–2000 characters). Found, open items only, and not your own. |
| 👤 | `GET /claims` | Students get their own, admins get all (or their own with `mine=true`). Filters: `status`, `itemId`, `page`, `limit` |
| 👤 | `GET /claims/:id` | Claimant or admin |

A claim has `id`, `itemId`, `claimantId`, `proofText`, `status` (`pending`/`approved`/`rejected`), `adminNotes`,
`createdAt`, `resolvedAt` and the full `item`. Admins also get `claimant`.

### Notifications

| | Endpoint | Notes |
|---|---|---|
| 👤 | `GET /notifications` | Filters: `unread=true`, `page`, `limit`. `meta.unread` is the badge count. |
| 👤 | `POST /notifications/:id/read` | |
| 👤 | `POST /notifications/read-all` | `204` |

Link a notification to `itemId`. For matches, that is the other person's item, and `relatedItemId` is the user's own.
The server creates all notifications; the frontend never does.

### Admin

| | Endpoint | Notes |
|---|---|---|
| 🛡️ | `GET /admin/stats` | `openItems`, `claimedItems`, `returnedItems`, `pendingClaims`, `users` |
| 🛡️ | `POST /admin/claims/:id/approve` | Optional `{ "notes": "..." }`, shown to the claimant. Also marks the item `claimed`, rejects other claims and notifies everyone. |
| 🛡️ | `POST /admin/claims/:id/reject` | Optional `{ "notes": "..." }` |
| 🛡️ | `PATCH /admin/items/:id/status` | `{ "status": "returned" }` after handover, or `"open"` to undo a mistaken approval |
| 🛡️ | `GET /admin/users` | Filters: `q`, `page`, `limit` |
| 🛡️ | `PATCH /admin/users/:id/role` | `{ "role": "admin" }` or `"student"`. Not your own. |

## How the React app uses it

The React app in `client/src` is connected to this API.

- `services/api.js` is the only file that calls the API. Add new calls there.
- `utils/useLoad.js` loads data for a page: `const { data, loading, error, reload } = useLoad(() => api.getItems(), [])`.
- `context/AuthContext.jsx` keeps the logged-in user. Use `useAuth()`.
- When the website is deployed on a different address from the API, set `VITE_API_URL` before building (see `client/.env.example`).
