const path = require('path');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const swaggerUi = require('swagger-ui-express');
const openapi = require('./openapi');
const { createMailer } = require('./mailer');
const { ApiError, errorHandler } = require('./errors');
const { authenticate } = require('./auth');
const { CATEGORIES, LOCATIONS } = require('./schemas');
const createLimits = require('./limits');
const authRoutes = require('./routes/auth');
const { itemRoutes } = require('./routes/items');
const { claimRoutes } = require('./routes/claims');
const notificationRoutes = require('./routes/notifications');
const adminRoutes = require('./routes/admin');

function createApp({ db, config, mailer = createMailer(config) }) {
  const app = express();
  app.locals.config = config;
  app.set('trust proxy', config.trustProxy);
  const limits = createLimits(config.rateLimits);
  const context = { db, config, limits, mailer };

  app.use(helmet());
  app.use(cors({ origin: config.corsOrigins, maxAge: 600 }));

  // For the hosting platform's health check.
  app.get('/health', async (req, res) => {
    await db.query('SELECT 1');
    res.json({ status: 'ok' });
  });

  app.get('/', (req, res) => res.redirect('/docs'));
  app.get('/openapi.json', (req, res) => res.json(openapi));
  app.use('/docs', swaggerUi.serve, swaggerUi.setup(openapi, {
    customSiteTitle: 'KNUST FindIt API',
    swaggerOptions: { persistAuthorization: true }
  }));
  const pages = path.join(__dirname, '..', 'public');
  app.get('/reset-password', (req, res) => {
    res.set('Cache-Control', 'no-store').sendFile('reset-password.html', { root: pages });
  });
  app.get('/reset-password.js', (req, res) => res.sendFile('reset-password.js', { root: pages }));

  const api = express.Router();
  api.use(limits.all);
  // PostgreSQL text cannot contain NUL, so no valid id or search can either.
  api.use((req, res, next) => {
    if (/%00|\0/.test(req.originalUrl)) throw new ApiError(400, 'BAD_REQUEST', 'The address contains an invalid character.');
    next();
  });
  api.use((req, res, next) => { res.set('Cache-Control', 'no-store'); next(); });
  api.use(express.json({ limit: '1mb' })); // fits a 500 KB photo as base64
  api.use(authenticate(db));
  api.get('/options', (req, res) => res.json({
    data: { categories: CATEGORIES, locations: LOCATIONS, passwordReset: config.passwordReset }
  }));
  api.use('/auth', authRoutes(context));
  api.use('/items', itemRoutes(context));
  api.use('/claims', claimRoutes(context));
  api.use('/notifications', notificationRoutes(context));
  api.use('/admin', adminRoutes(context));
  app.use('/api/v1', api);

  app.use((req) => { throw new ApiError(404, 'NOT_FOUND', `No such endpoint: ${req.method} ${req.path}`); });
  app.use(errorHandler);
  return app;
}

module.exports = { createApp };
