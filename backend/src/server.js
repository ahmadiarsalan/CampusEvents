require('dotenv').config();
const { createPool } = require('./config/database');
const { createSessionMiddleware } = require('./config/session');
const { createApp } = require('./app');

async function start() {
  const pool = createPool();
  const { redisClient, middleware } = await createSessionMiddleware();
  const app = createApp({ pool, sessionMiddleware: middleware });
  const port = Number(process.env.PORT || 4000);
  const server = app.listen(port, () => console.log(`Campus Events API listening on port ${port}`));

  const shutdown = () => {
    server.close(async () => {
      await Promise.all([pool.end(), redisClient.quit()]);
      process.exit(0);
    });
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

start().catch((error) => {
  console.error('Failed to start Campus Events API:', error);
  process.exitCode = 1;
});
