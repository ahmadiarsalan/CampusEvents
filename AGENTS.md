# Campus Events – Agent Instructions

## Stack
Node.js, Express, MySQL, Redis-backed express-session, React, Bootstrap 5.

## Architecture
MVC with a Service Layer. Routes map HTTP endpoints; middleware handles session authentication and role authorization; controllers translate HTTP to service calls; services own business rules; models own SQL access. Controllers must not implement business rules or execute SQL directly.

## Business rules
R1 capacity; R2 FIFO waitlist; R3 automatic promotion; R4 one registration per student/event; R5 no register/cancel after event start; R6 capacity cannot be reduced below confirmed count; R7 cancelled events disappear from public list but remain in My Events.

## Data and security
Use parameterized SQL, InnoDB, transactions and row locks for registration changes. Never expose password hashes. Never commit .env or credentials. Redis is the session store, not the primary database. Regenerate session IDs after authentication. Enforce roles server-side.

## Testing
Every R1–R7 rule requires automated tests. Add API tests for authentication and authorization, and concurrency tests against real MySQL before release. Run `cd backend && npm test`.
