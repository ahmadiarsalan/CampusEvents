function createRegistrationModel(pool) {
  return {
    async withTransaction(work) {
      const connection = await pool.getConnection();
      try {
        await connection.beginTransaction();
        const tx = {
          findEventForUpdate: async (eventId) => {
            const [rows] = await connection.execute(
              'SELECT id, starts_at, capacity, status FROM events WHERE id = ? FOR UPDATE',
              [eventId],
            );
            return rows[0] || null;
          },
          findRegistration: async (eventId, userId) => {
            const [rows] = await connection.execute(
              'SELECT id, status FROM registrations WHERE event_id = ? AND user_id = ? FOR UPDATE',
              [eventId, userId],
            );
            return rows[0] || null;
          },
          countConfirmed: async (eventId) => {
            const [rows] = await connection.execute(
              "SELECT COUNT(*) AS count FROM registrations WHERE event_id = ? AND status = 'confirmed'",
              [eventId],
            );
            return Number(rows[0].count);
          },
          saveRegistration: async (eventId, userId, status) => {
            await connection.execute(
              `INSERT INTO registrations (event_id, user_id, status) VALUES (?, ?, ?)
               ON DUPLICATE KEY UPDATE status = VALUES(status), created_at = CURRENT_TIMESTAMP`,
              [eventId, userId, status],
            );
          },
          cancelRegistration: async (registrationId) => {
            await connection.execute(
              "UPDATE registrations SET status = 'cancelled' WHERE id = ?",
              [registrationId],
            );
          },
          oldestWaitlisted: async (eventId) => {
            const [rows] = await connection.execute(
              `SELECT id FROM registrations
               WHERE event_id = ? AND status = 'waitlisted'
               ORDER BY created_at ASC, id ASC LIMIT 1 FOR UPDATE`,
              [eventId],
            );
            return rows[0] || null;
          },
          promote: async (registrationId) => {
            await connection.execute(
              "UPDATE registrations SET status = 'confirmed' WHERE id = ?",
              [registrationId],
            );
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
                e.status AS event_status, r.status AS registration_status, r.created_at AS registered_at
         FROM registrations r JOIN events e ON e.id = r.event_id
         WHERE r.user_id = ? ORDER BY e.starts_at ASC`,
        [userId],
      );
      return rows;
    },
  };
}

module.exports = { createRegistrationModel };
