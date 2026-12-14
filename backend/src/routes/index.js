const express = require('express');
const { requireAuth, requireRole } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const { asyncHandler } = require('../utils/asyncHandler');
const { registerSchema, loginSchema, eventSchema } = require('../validation/schemas');
const { createAuthController } = require('../controllers/authController');
const { createEventController } = require('../controllers/eventController');
const { createRegistrationController } = require('../controllers/registrationController');

function createRouter(services, userModel) {
  const router = express.Router();
  const auth = createAuthController(services.auth);
  const events = createEventController(services.events);
  const registrations = createRegistrationController(services.registrations);

  router.post('/auth/register', validate(registerSchema), asyncHandler(auth.register));
  router.post('/auth/login', validate(loginSchema), asyncHandler(auth.login));
  router.post('/auth/logout', requireAuth, auth.logout);
  router.get('/auth/me', requireAuth, auth.me);

  router.get('/events', asyncHandler(events.list));
  router.get('/events/:id', asyncHandler(events.get));
  router.post('/events', requireAuth, requireRole('organizer', 'admin'), validate(eventSchema), asyncHandler(events.create));
  router.patch('/events/:id', requireAuth, requireRole('organizer', 'admin'), validate(eventSchema), asyncHandler(events.update));
  router.post('/events/:id/cancel', requireAuth, requireRole('organizer', 'admin'), asyncHandler(events.cancel));
  router.get('/events/:id/participants', requireAuth, requireRole('organizer', 'admin'), asyncHandler(events.participants));
  router.post('/events/:id/register', requireAuth, requireRole('student'), asyncHandler(registrations.register));
  router.delete('/events/:id/register', requireAuth, requireRole('student'), asyncHandler(registrations.cancel));
  router.get('/my-events', requireAuth, requireRole('student'), asyncHandler(events.myEvents));

  router.get('/admin/users', requireAuth, requireRole('admin'), asyncHandler(async (req, res) => {
    res.json({ users: await userModel.list() });
  }));
  return router;
}

module.exports = { createRouter };
