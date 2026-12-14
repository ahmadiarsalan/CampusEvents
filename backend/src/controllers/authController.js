function createAuthController(authService) {
  return {
    register: async (req, res, next) => {
      try {
        const user = await authService.register(req.body);
        req.session.regenerate((error) => {
          if (error) return next(error);
          req.session.user = user;
          return req.session.save((saveError) => {
            if (saveError) return next(saveError);
            return res.status(201).json({ user });
          });
        });
      } catch (error) {
        next(error);
      }
    },
    login: async (req, res, next) => {
      try {
        const user = await authService.login(req.body);
        req.session.regenerate((error) => {
          if (error) return next(error);
          req.session.user = user;
          return req.session.save((saveError) => {
            if (saveError) return next(saveError);
            return res.json({ user });
          });
        });
      } catch (error) {
        next(error);
      }
    },
    logout: (req, res, next) => {
      req.session.destroy((error) => {
        if (error) return next(error);
        res.clearCookie('campus.sid');
        return res.status(204).end();
      });
    },
    me: (req, res) => res.json({ user: req.session.user }),
  };
}

module.exports = { createAuthController };
