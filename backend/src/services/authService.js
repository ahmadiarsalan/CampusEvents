const bcrypt = require('bcryptjs');
const { HttpError } = require('../utils/httpError');

function createAuthService(userModel) {
  return {
    async register({ name, email, password }) {
      const normalizedEmail = email.trim().toLowerCase();
      if (await userModel.findByEmail(normalizedEmail)) {
        throw new HttpError(409, 'An account with this email already exists');
      }
      const passwordHash = await bcrypt.hash(password, 12);
      return userModel.create({ name: name.trim(), email: normalizedEmail, passwordHash });
    },
    async login({ email, password }) {
      const user = await userModel.findByEmail(email.trim().toLowerCase());
      if (!user || !(await bcrypt.compare(password, user.password_hash))) {
        throw new HttpError(401, 'Invalid email or password');
      }
      return { id: user.id, name: user.name, email: user.email, role: user.role };
    },
  };
}

module.exports = { createAuthService };
