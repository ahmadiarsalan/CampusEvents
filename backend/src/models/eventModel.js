function toDatabaseDate(value) {
  return new Date(value).toISOString().slice(0, 19).replace('T', ' ');
}

function createEventModel(pool) {
  return {
    async listPublic() {
      const [rows] = await pool.execute(
        `SELECT e.id, e.title, e.description, e.location, e.starts_at, e.ends_at,
                e.capacity, e.status, e.created_by, u.name AS organizer_name
         FROM events e JOIN users u ON u.id = e.created_by
         WHERE e.status = 'published' AND e.starts_at > UTC_TIMESTAMP()
         ORDER BY e.starts_at ASC`,
      );
      return rows;
    },
    async findPublicById(id) {
      const [rows] = await pool.execute(
        `SELECT e.id, e.title, e.description, e.location, e.starts_at, e.ends_at,
                e.capacity, e.status, e.created_by, u.name AS organizer_name
         FROM events e JOIN users u ON u.id = e.created_by
         WHERE e.id = ? AND e.status = 'published'`,
        [id],
      );
      return rows[0] || null;
    },
    async findForManager(id) {
      const [rows] = await pool.execute('SELECT * FROM events WHERE id = ?', [id]);
      return rows[0] || null;
    },
    async create(event) {
      const [result] = await pool.execute(
        `INSERT INTO events
          (title, description, location, starts_at, ends_at, capacity, status, created_by)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          event.title, event.description, event.location, toDatabaseDate(event.startsAt),
          toDatabaseDate(event.endsAt), event.capacity, event.status, event.createdBy,
        ],
      );
      return this.findForManager(result.insertId);
    },
    async withTransaction(work) {
      const connection = await pool.getConnection();
      try {
        await connection.beginTransaction();
        const tx = {
          findByIdForUpdate: async (id) => {
            const [rows] = await connection.execute('SELECT * FROM events WHERE id = ? FOR UPDATE', [id]);
            return rows[0] || null;
          },
          countConfirmed: async (id) => {
            const [rows] = await connection.execute(
              "SELECT COUNT(*) AS count FROM registrations WHERE event_id = ? AND status = 'confirmed'",
              [id],
            );
            return Number(rows[0].count);
          },
          update: async (id, fields) => {
            const [result] = await connection.execute(
              `UPDATE events SET title = ?, description = ?, location = ?, starts_at = ?,
                 ends_at = ?, capacity = ?, status = ? WHERE id = ?`,
              [
                fields.title, fields.description, fields.location,
                toDatabaseDate(fields.startsAt || fields.starts_at),
                toDatabaseDate(fields.endsAt || fields.ends_at),
                fields.capacity, fields.status, id,
              ],
            );
            return result.affectedRows > 0;
          },
        };
        const result = await work(tx);
        await connection.commit();
        return result;
      } catch (error) {
        await connection.rollback();
        throw error;
      } finally {
        connection.release();
      }
    },
    async listForUser(userId) {
      const [rows] = await pool.execute(
        `SELECT e.id, e.title, e.description, e.location, e.starts_at, e.ends_at,
                e.capacity, e.status, r.status AS registration_status, r.created_at AS registered_at
         FROM registrations r JOIN events e ON e.id = r.event_id
         WHERE r.user_id = ? ORDER BY e.starts_at ASC`,
        [userId],
      );
      return rows;
    },
    async listParticipants(eventId) {
      const [rows] = await pool.execute(
        `SELECT u.id, u.name, u.email, r.status, r.created_at
         FROM registrations r JOIN users u ON u.id = r.user_id
         WHERE r.event_id = ? AND r.status IN ('confirmed', 'waitlisted')
         ORDER BY CASE r.status WHEN 'confirmed' THEN 0 ELSE 1 END, r.created_at ASC, r.id ASC`,
        [eventId],
      );
      return rows;
    },
  };
}

module.exports = { createEventModel };
