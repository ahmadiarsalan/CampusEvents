const express = require('express');
const cors = require('cors');
const { createUserModel } = require('./models/userModel');
const { createEventModel } = require('./models/eventModel');
const { createRegistrationModel } = require('./models/registrationModel');
const { createAuthService } = require('./services/authService');
const { createEventService } = require('./services/eventService');
const { createRegistrationService } = require('./services/registrationService');
const { createRouter } = require('./routes');
const { notFound, errorHandler } = require('./middleware/errors');

function createApp({ pool, sessionMiddleware, env = process.env }) {
  const userModel = createUserModel(pool);
  const eventModel = createEventModel(pool);
  const registrationModel = createRegistrationModel(pool);
  const services = {
    auth: createAuthService(userModel),
    events: createEventService(eventModel, registrationModel),
    registrations: createRegistrationService(registrationModel),
  };
  const app = express();
  app.disable('x-powered-by');
  app.use(cors({ origin: env.FRONTEND_ORIGIN || 'http://localhost:5173', credentials: true }));
  app.use(express.json({ limit: '1mb' }));
  app.use(sessionMiddleware);
  app.get('/api/health', (req, res) => res.json({ status: 'ok' }));
  app.use('/api', createRouter(services, userModel));
  app.use(notFound);
  app.use(errorHandler);
  return app;
}

module.exports = { createApp };
