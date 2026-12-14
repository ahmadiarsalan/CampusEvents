const test = require('node:test');
const assert = require('node:assert/strict');
const { eventSchema } = require('../src/validation/schemas');

test('event validation accepts ISO timestamps with offsets', () => {
  const result = eventSchema.safeParse({
    title: 'Campus meetup',
    description: 'Meet fellow students',
    location: 'Student center',
    startsAt: '2027-03-01T10:00:00+03:30',
    endsAt: '2027-03-01T11:00:00+03:30',
    capacity: 40,
    status: 'published',
  });
  assert.equal(result.success, true);
});

test('event validation rejects end times before start times', () => {
  const result = eventSchema.safeParse({
    title: 'Campus meetup',
    description: 'Meet fellow students',
    location: 'Student center',
    startsAt: '2027-03-01T11:00:00Z',
    endsAt: '2027-03-01T10:00:00Z',
    capacity: 40,
    status: 'published',
  });
  assert.equal(result.success, false);
});
