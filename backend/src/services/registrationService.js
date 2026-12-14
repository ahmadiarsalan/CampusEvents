const { HttpError } = require('../utils/httpError');

function eventHasStarted(startsAt, now) {
  const value = typeof startsAt === 'string' && !/[zZ]|[+-]\d{2}:\d{2}$/.test(startsAt)
    ? `${startsAt.replace(' ', 'T')}Z`
    : startsAt;
  return new Date(value).getTime() <= now.getTime();
}

function createRegistrationService(registrationModel, { clock = () => new Date() } = {}) {
  return {
    async register(eventId, userId) {
      return registrationModel.withTransaction(async (tx) => {
        const event = await tx.findEventForUpdate(eventId);
        if (!event || event.status !== 'published') throw new HttpError(404, 'Event not found');
        if (eventHasStarted(event.starts_at, clock())) {
          throw new HttpError(409, 'Registration is closed because the event has started');
        }
        const existing = await tx.findRegistration(eventId, userId);
        if (existing && existing.status !== 'cancelled') {
          throw new HttpError(409, 'You are already registered for this event');
        }
        const confirmedCount = await tx.countConfirmed(eventId);
        const status = confirmedCount < Number(event.capacity) ? 'confirmed' : 'waitlisted';
        await tx.saveRegistration(eventId, userId, status);
        return { eventId: Number(eventId), status };
      });
    },
    async cancel(eventId, userId) {
      return registrationModel.withTransaction(async (tx) => {
        const event = await tx.findEventForUpdate(eventId);
        if (!event) throw new HttpError(404, 'Event not found');
        if (eventHasStarted(event.starts_at, clock())) {
          throw new HttpError(409, 'Registration cannot be cancelled after the event has started');
        }
        const registration = await tx.findRegistration(eventId, userId);
        if (!registration || registration.status === 'cancelled') {
          throw new HttpError(404, 'Active registration not found');
        }
        const wasConfirmed = registration.status === 'confirmed';
        await tx.cancelRegistration(registration.id);
        let promotedRegistrationId = null;
        if (wasConfirmed) {
          const next = await tx.oldestWaitlisted(eventId);
          if (next) {
            await tx.promote(next.id);
            promotedRegistrationId = next.id;
          }
        }
        return { cancelled: true, promotedRegistrationId };
      });
    },
  };
}

module.exports = { createRegistrationService, eventHasStarted };
