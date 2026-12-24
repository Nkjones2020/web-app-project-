class ApiError extends Error {
  constructor(status, code, message, details) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

const notFound = (what) => new ApiError(404, 'NOT_FOUND', `${what} not found.`);
const conflict = (code, message) => new ApiError(409, code, message);
const forbidden = (message = 'You do not have permission to do this.') => new ApiError(403, 'FORBIDDEN', message);

/** Validates input against a zod schema, reporting every bad field at once. */
function parse(schema, input) {
  const result = schema.safeParse(input ?? {});
  if (result.success) return result.data;
  const details = result.error.issues.map((i) => ({ field: i.path.join('.') || null, message: i.message }));
  throw new ApiError(400, 'VALIDATION_ERROR', 'Some fields are missing or invalid.', details);
}

// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err);
  let e = err;
  if (!(e instanceof ApiError)) {
    if (err.type === 'entity.too.large') e = new ApiError(413, 'TOO_LARGE', 'The request is too large.');
    else if (err.type === 'entity.parse.failed') e = new ApiError(400, 'INVALID_JSON', 'The request body is not valid JSON.');
    else if (err.status >= 400 && err.status < 500) e = new ApiError(err.status, 'BAD_REQUEST', 'The request could not be read.');
    else {
      console.error(`${req.method} ${req.path} failed:`, err);
      e = new ApiError(500, 'INTERNAL_ERROR', 'Something went wrong. Please try again.');
    }
  }
  const error = { code: e.code, message: e.message };
  if (e.details) error.details = e.details;
  res.status(e.status).json({ error });
}

module.exports = { ApiError, notFound, conflict, forbidden, parse, errorHandler };
