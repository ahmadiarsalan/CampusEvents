function createRegistrationController(registrationService) {
  return {
    register: async (req, res) => res.status(201).json({
      registration: await registrationService.register(req.params.id, req.session.user.id),
    }),
    cancel: async (req, res) => res.json({
      result: await registrationService.cancel(req.params.id, req.session.user.id),
    }),
  };
}

module.exports = { createRegistrationController };
