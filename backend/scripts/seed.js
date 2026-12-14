require('dotenv').config();
const bcrypt = require('bcryptjs');
const { createPool } = require('../src/config/database');

async function seed() {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('Seed accounts are disabled in production');
  }
  const pool = createPool();
  const accounts = [
    { name: 'Campus Student', email: 'student@campus.test', password: 'Student123!', role: 'student' },
    { name: 'Campus Organizer', email: 'organizer@campus.test', password: 'Organizer123!', role: 'organizer' },
    { name: 'Campus Admin', email: 'admin@campus.test', password: 'Admin123!', role: 'admin' },
  ];
  try {
    for (const account of accounts) {
      const passwordHash = await bcrypt.hash(account.password, 12);
      await pool.execute(
        `INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE name = VALUES(name), password_hash = VALUES(password_hash), role = VALUES(role)`,
        [account.name, account.email, passwordHash, account.role],
      );
    }
    console.log('Development accounts created or updated.');
  } finally {
    await pool.end();
  }
}

seed().catch((error) => {
  console.error('Failed to seed development accounts:', error);
  process.exitCode = 1;
});
