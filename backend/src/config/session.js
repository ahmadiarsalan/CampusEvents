const session = require('express-session');
const RedisStore = require('connect-redis').default;
const { createClient } = require('redis');

async function createSessionMiddleware(env = process.env) {
  if (!env.SESSION_SECRET || env.SESSION_SECRET.length < 32) {
    throw new Error('SESSION_SECRET must contain at least 32 characters');
  }
  if (!env.REDIS_URL) {
    throw new Error('REDIS_URL is required');
  }

  const redisClient = createClient({ url: env.REDIS_URL });
  redisClient.on('error', (error) => console.error('Redis client error:', error));
  await redisClient.connect();

  return {
    redisClient,
    middleware: session({
      store: new RedisStore({ client: redisClient }),
      name: 'campus.sid',
      secret: env.SESSION_SECRET,
      resave: false,
      saveUninitialized: false,
      cookie: {
        httpOnly: true,
        secure: env.NODE_ENV === 'production',
        sameSite: 'lax',
        maxAge: Number(env.SESSION_TTL_MS || 86400000),
      },
    }),
  };
}

module.exports = { createSessionMiddleware };
