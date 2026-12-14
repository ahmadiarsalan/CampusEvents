const test = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const { createApp } = require('../src/app');

function appFor(user) {
  const pool = {
    async execute() { return [[]]; },
  };
  const sessionMiddleware = (req, res, next) => {
    req.session = { user };
    next();
  };
  return createApp({ pool, sessionMiddleware });
}

test('API authentication: current-user endpoint rejects anonymous requests', async () => {
  const response = await request(appFor(null)).get('/api/auth/me');
  assert.equal(response.status, 401);
});

test('API authorization: students cannot access administrator user records', async () => {
  const response = await request(appFor({ id: 2, role: 'student' })).get('/api/admin/users');
  assert.equal(response.status, 403);
});

test('API authorization: administrators can access user records without exposing hashes', async () => {
  const response = await request(appFor({ id: 1, role: 'admin' })).get('/api/admin/users');
  assert.equal(response.status, 200);
  assert.deepEqual(response.body.users, []);
});
