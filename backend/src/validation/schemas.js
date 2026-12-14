const { z } = require('zod');

const registerSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(255),
  password: z.string().min(8).max(72),
});

const loginSchema = z.object({
  email: z.string().trim().email().max(255),
  password: z.string().min(1).max(72),
});

const eventSchema = z.object({
  title: z.string().trim().min(3).max(180),
  description: z.string().trim().min(1).max(10000),
  location: z.string().trim().min(2).max(255),
  startsAt: z.string().datetime({ offset: true }),
  endsAt: z.string().datetime({ offset: true }),
  capacity: z.number().int().positive(),
  status: z.enum(['draft', 'published']).default('draft'),
}).refine((event) => new Date(event.endsAt) > new Date(event.startsAt), {
  path: ['endsAt'],
  message: 'End time must be after start time',
});

module.exports = { registerSchema, loginSchema, eventSchema };
