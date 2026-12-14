function createUserModel(pool) {
  return {
    async findByEmail(email) {
      const [rows] = await pool.execute(
        'SELECT id, name, email, password_hash, role FROM users WHERE email = ?',
        [email],
      );
      return rows[0] || null;
    },
    async create({ name, email, passwordHash, role = 'student' }) {
      const [result] = await pool.execute(
        'INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)',
        [name, email, passwordHash, role],
      );
      return { id: result.insertId, name, email, role };
    },
    async findPublicById(id) {
      const [rows] = await pool.execute(
        'SELECT id, name, email, role FROM users WHERE id = ?',
        [id],
      );
      return rows[0] || null;
    },
    async list() {
      const [rows] = await pool.execute(
        'SELECT id, name, email, role, created_at FROM users ORDER BY created_at DESC',
      );
      return rows;
    },
  };
}

module.exports = { createUserModel };
