const { rateLimit, ipKeyGenerator } = require('express-rate-limit');
const { ApiError } = require('./errors');

// Many students share one campus Wi-Fi address, so per-address limits are generous
// and the strict limit is per address + account.
module.exports = (enabled) => {
  const limit = (minutes, max, options = {}) => rateLimit({
    windowMs: minutes * 60_000,
    limit: max,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    skip: () => !enabled,
    handler: (req, res, next) => next(new ApiError(429, 'TOO_MANY_REQUESTS', 'Too many attempts. Please wait and try again.')),
    ...options
  });
  const email = (req) => String(req.body?.email ?? '').trim().toLowerCase().slice(0, 254);
  return {
    all: limit(1, 1000),
    signup: limit(60, 60),
    loginIp: limit(15, 200, { skipSuccessfulRequests: true }),
    loginAccount: limit(15, 10, {
      skipSuccessfulRequests: true,
      keyGenerator: (req) => `${ipKeyGenerator(req.ip)}|${email(req)}`
    }),
    forgotIp: limit(60, 60),
    forgotAccount: limit(60, 5, { keyGenerator: (req) => `${ipKeyGenerator(req.ip)}|${email(req)}` }),
    verifyEmail: limit(15, 20, { keyGenerator: (req) => req.user.id }),
    sendCode: limit(60, 5, { keyGenerator: (req) => req.user.id }),
    resetPassword: limit(15, 60),
    changePassword: limit(15, 10, { keyGenerator: (req) => req.user.id })
  };
};
