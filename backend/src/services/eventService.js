const { HttpError } = require('../utils/httpError');

function mayManage(user, event) {
  return user.role === 'admin' || (user.role === 'organizer' && Number(user.id) === Number(event.created_by));
}

function createEventService(eventModel, registrationModel) {
  return {
    listPublic: () => eventModel.listPublic(),
    async getPublic(id) {
      const event = await eventModel.findPublicById(id);
      if (!event) throw new HttpError(404, 'Event not found');
      return event;
    },
    async create(input, user) {
      return eventModel.create({ ...input, createdBy: user.id });
    },
    async update(id, input, user) {
      return eventModel.withTransaction(async (tx) => {
        const event = await tx.findByIdForUpdate(id);
        if (!event) throw new HttpError(404, 'Event not found');
        if (!mayManage(user, event)) throw new HttpError(403, 'You cannot manage this event');
        const updated = { ...event, ...input };
        if (updated.capacity < await tx.countConfirmed(id)) {
          throw new HttpError(409, 'Capacity cannot be lower than the confirmed registration count');
        }
        await tx.update(id, updated);
        return { ...updated, id: event.id };
      });
    },
    async cancel(id, user) {
      return eventModel.withTransaction(async (tx) => {
        const event = await tx.findByIdForUpdate(id);
        if (!event) throw new HttpError(404, 'Event not found');
        if (!mayManage(user, event)) throw new HttpError(403, 'You cannot manage this event');
        const updated = { ...event, status: 'cancelled' };
        await tx.update(id, updated);
        return { id: event.id, status: 'cancelled' };
      });
    },
    async listMyEvents(userId) {
      return registrationModel.listForUser(userId);
    },
    async listParticipants(eventId, user) {
      const event = await eventModel.findForManager(eventId);
      if (!event) throw new HttpError(404, 'Event not found');
      if (!mayManage(user, event)) throw new HttpError(403, 'You cannot view this event’s participants');
      return eventModel.listParticipants(eventId);
    },
  };
}

module.exports = { createEventService };
