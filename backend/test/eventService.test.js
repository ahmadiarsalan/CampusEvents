const test = require('node:test');
const assert = require('node:assert/strict');
const { createEventService } = require('../src/services/eventService');

test('R6: event capacity cannot be reduced below confirmed registrations', async () => {
  const original = {
    id: 8,
    created_by: 3,
    title: 'Campus talk',
    description: 'Talk',
    location: 'Hall',
    starts_at: '2027-02-01 10:00:00',
    ends_at: '2027-02-01 11:00:00',
    capacity: 5,
    status: 'published',
  };
  let updated = false;
  const eventModel = {
    async withTransaction(work) {
      return work({
        async findByIdForUpdate() { return original; },
        async countConfirmed() { return 3; },
        async update() { updated = true; },
      });
    },
  };
  const service = createEventService(eventModel, {});
  await assert.rejects(
    service.update(8, {
      title: 'Campus talk',
      description: 'Talk',
      location: 'Hall',
      startsAt: '2027-02-01T10:00:00Z',
      endsAt: '2027-02-01T11:00:00Z',
      capacity: 2,
      status: 'published',
    }, { id: 3, role: 'organizer' }),
    { status: 409 },
  );
  assert.equal(updated, false);
});

test('R7: public event listing excludes cancelled events while My Events retains them', async () => {
  const cancelledEvent = { id: 8, event_status: 'cancelled', registration_status: 'confirmed' };
  let publicSql = '';
  const pool = {
    async execute(sql) {
      publicSql = sql;
      return [[{ id: 9, status: 'published' }]];
    },
  };
  const { createEventModel } = require('../src/models/eventModel');
  const eventModel = createEventModel(pool);
  const events = await eventModel.listPublic();
  assert.match(publicSql, /WHERE e\.status = 'published'/);
  assert.deepEqual(events, [{ id: 9, status: 'published' }]);

  const registrationModel = {
    async listForUser() { return [cancelledEvent]; },
  };
  const service = createEventService(eventModel, registrationModel);
  assert.deepEqual(await service.listMyEvents(1), [cancelledEvent]);
});
