const test = require('node:test');
const assert = require('node:assert/strict');
const { createRegistrationService } = require('../src/services/registrationService');

function createRegistrationFixture({ capacity = 1, startsAt = '2027-01-10 12:00:00', registrations = [] } = {}) {
  const state = {
    event: { id: 5, status: 'published', capacity, starts_at: startsAt },
    registrations: registrations.map((entry, index) => ({
      id: index + 1,
      created_at: index + 1,
      ...entry,
    })),
    nextId: registrations.length + 1,
  };
  const model = {
    async withTransaction(work) {
      return work({
        async findEventForUpdate() { return state.event; },
        async findRegistration(eventId, userId) {
          return state.registrations.find((entry) => entry.event_id === Number(eventId) && entry.user_id === Number(userId)) || null;
        },
        async countConfirmed(eventId) {
          return state.registrations.filter((entry) => entry.event_id === Number(eventId) && entry.status === 'confirmed').length;
        },
        async saveRegistration(eventId, userId, status) {
          const entry = state.registrations.find((row) => row.event_id === Number(eventId) && row.user_id === Number(userId));
          if (entry) {
            entry.status = status;
            entry.created_at = Date.now();
          } else {
            state.registrations.push({
              id: state.nextId++,
              event_id: Number(eventId),
              user_id: Number(userId),
              status,
              created_at: Date.now(),
            });
          }
        },
        async cancelRegistration(registrationId) {
          state.registrations.find((entry) => entry.id === registrationId).status = 'cancelled';
        },
        async oldestWaitlisted(eventId) {
          return state.registrations
            .filter((entry) => entry.event_id === Number(eventId) && entry.status === 'waitlisted')
            .sort((a, b) => a.created_at - b.created_at || a.id - b.id)[0] || null;
        },
        async promote(registrationId) {
          state.registrations.find((entry) => entry.id === registrationId).status = 'confirmed';
        },
      });
    },
  };
  const service = createRegistrationService(model, {
    clock: () => new Date('2027-01-01T00:00:00.000Z'),
  });
  return { service, state };
}

test('R1: full events place a new registration on the waitlist', async () => {
  const { service } = createRegistrationFixture({
    registrations: [{ event_id: 5, user_id: 10, status: 'confirmed' }],
  });
  assert.deepEqual(await service.register(5, 11), { eventId: 5, status: 'waitlisted' });
});

test('R2 and R3: cancelling a confirmed place promotes the oldest waitlisted student', async () => {
  const { service, state } = createRegistrationFixture({
    registrations: [
      { event_id: 5, user_id: 10, status: 'confirmed' },
      { event_id: 5, user_id: 11, status: 'waitlisted' },
      { event_id: 5, user_id: 12, status: 'waitlisted' },
    ],
  });
  const result = await service.cancel(5, 10);
  assert.equal(result.promotedRegistrationId, 2);
  assert.deepEqual(state.registrations.map((entry) => entry.status), ['cancelled', 'confirmed', 'waitlisted']);
});

test('R4: an active duplicate registration is rejected', async () => {
  const { service } = createRegistrationFixture({
    registrations: [{ event_id: 5, user_id: 10, status: 'confirmed' }],
  });
  await assert.rejects(service.register(5, 10), { status: 409 });
});

test('R5: registration and cancellation are rejected after an event starts', async () => {
  const { service } = createRegistrationFixture({
    startsAt: '2026-12-31 23:59:00',
    registrations: [{ event_id: 5, user_id: 10, status: 'confirmed' }],
  });
  await assert.rejects(service.register(5, 11), { status: 409 });
  await assert.rejects(service.cancel(5, 10), { status: 409 });
});
