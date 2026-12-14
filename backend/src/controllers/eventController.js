function createEventController(eventService) {
  return {
    list: async (req, res) => res.json({ events: await eventService.listPublic() }),
    get: async (req, res) => res.json({ event: await eventService.getPublic(req.params.id) }),
    create: async (req, res) => res.status(201).json({
      event: await eventService.create(req.body, req.session.user),
    }),
    update: async (req, res) => res.json({
      event: await eventService.update(req.params.id, req.body, req.session.user),
    }),
    cancel: async (req, res) => res.json({
      event: await eventService.cancel(req.params.id, req.session.user),
    }),
    myEvents: async (req, res) => res.json({
      events: await eventService.listMyEvents(req.session.user.id),
    }),
    participants: async (req, res) => res.json({
      participants: await eventService.listParticipants(req.params.id, req.session.user),
    }),
  };
}

module.exports = { createEventController };
