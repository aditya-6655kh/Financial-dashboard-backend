# Finance Dashboard Backend

A Node.js + Express backend for financial record management with JWT authentication, role-based access control, Prisma ORM, analytics aggregation endpoints, and pagination/filtering support.

## Overview

This server provides:

- User registration and login
- JWT-based authentication
- Role-based authorization (`VIEWER`, `ANALYST`, `ADMIN`)
- Financial record CRUD with validation
- Dashboard analytics summary endpoint
- PostgreSQL persistence via Prisma

## Tech Stack

- Node.js (CommonJS)
- Express 5
- Prisma ORM + PostgreSQL
- Zod (request validation)
- JWT (`jsonwebtoken`)
- bcrypt (password hashing)
- Morgan + CORS

## Project Structure

```text
src/
  app.js                    # Express app + middleware + route mounting
  server.js                 # Server bootstrap
  db/prisma.js              # Prisma client singleton
  middlewares/auth.js       # JWT auth + role authorization
  validators/validate.js    # Zod schemas and validation middleware
  routes/
    auth.routes.js
    records.routes.js
    analytics.routes.js
  controllers/
    auth.controller.js
    records.controller.js
    analytics.controller.js
prisma/
  schema.prisma
  migrations/
```

## Prerequisites

- Node.js 18+
- npm
- PostgreSQL database

## Installation

1. Install dependencies:

```bash
npm install
```

2. Create a `.env` file in the project root and set the variables listed in [Environment Variables](#environment-variables).

3. Apply migrations:

```bash
npx prisma migrate dev
```

4. (Optional) Regenerate Prisma client if needed:

```bash
npx prisma generate
```

## Environment Variables

Create a `.env` file in the project root:

```env
PORT=3000
JWT_SECRET=your_strong_jwt_secret
DATABASE_URL="postgresql://USER:PASSWORD@HOST:PORT/DB_NAME?schema=public"
```

- `PORT`: Server port (defaults to `3000` if not set)
- `JWT_SECRET`: Secret used to sign/verify JWT tokens
- `DATABASE_URL`: Prisma PostgreSQL connection string

## Running the Server

Development:

```bash
npm run dev
```

Production:

```bash
npx prisma migrate deploy
npm start
```

Health check route:

- `GET /api/hello`

## Authentication and Authorization

### JWT

Protected routes require:

```http
Authorization: Bearer <token>
```

Token payload includes:

- `id`
- `role`

Token expiry: `24h`

### Account status

Only accounts with status `ACTIVE` that are not soft-deleted (`deletedAt` is empty) can use the API. The account is checked at login and again on every protected request, so deactivating a user also stops their existing tokens immediately.

- Login with the correct password on an inactive account: `403`
- Protected request with a token for an inactive or missing account: `401`

There is currently no API endpoint for deactivating users. Use `npx prisma studio` to set `status` to `INACTIVE`.

### Roles

- `VIEWER`: Can access analytics summary
- `ANALYST`: Can read records and analytics summary
- `ADMIN`: Full records management + analytics summary

New accounts are always created as `VIEWER`. Clients cannot choose their own role at registration.

There is currently no API endpoint for changing roles. To promote a user (including the first admin), run `npx prisma studio` and edit the user's `role`. The user must log in again afterwards, because the role is stored in the JWT. This also applies to demotions: the old role keeps working until the token expires.

## API Base URL

Local default:

```text
http://localhost:3000/api
```

## API Endpoints

### Auth

#### Register

- Method: `POST`
- Path: `/auth/register`
- Public: Yes

Request body:

```json
{
  "email": "user@example.com",
  "password": "StrongPassword123"
}
```

Validation rules:

- `email`: valid email address
- `password`: at least 8 characters

Any `role` sent in the request is ignored. New users always start as `VIEWER`.

Success response: `201`

```json
{
  "error": false,
  "message": "User created",
  "token": "<jwt>",
  "user": {
    "id": 1,
    "email": "user@example.com",
    "role": "VIEWER"
  }
}
```

#### Login

- Method: `POST`
- Path: `/auth/login`
- Public: Yes

Request body:

```json
{
  "email": "user@example.com",
  "password": "StrongPassword123"
}
```

Success response: `200`

```json
{
  "error": false,
  "message": "Login successful",
  "token": "<jwt>",
  "user": {
    "id": 1,
    "email": "user@example.com",
    "role": "VIEWER"
  }
}
```

---

### Records

All `/records` routes require a valid bearer token.

Routes with an `:id` return `400` if the id is not a positive integer, and `404` if the record does not exist or was deleted.

#### Create Record (ADMIN)

- Method: `POST`
- Path: `/records`
- Roles: `ADMIN`

Request body:

```json
{
  "amount": 1500,
  "type": "INCOME",
  "category": "Salary",
  "date": "2026-04-01",
  "notes": "April payroll"
}
```

Validation rules:

- `amount`: positive number
- `type`: `INCOME` or `EXPENSE`
- `category`: non-empty string
- `date`: valid date string
- `notes`: optional string

Success response: `201`

```json
{
  "error": false,
  "message": "Record created",
  "data": {
    "id": 10,
    "amount": "1500",
    "type": "INCOME",
    "category": "Salary",
    "date": "2026-04-01T00:00:00.000Z",
    "notes": "April payroll",
    "createdById": 1,
    "createdAt": "2026-04-06T10:00:00.000Z"
  }
}
```

#### List Records (ANALYST, ADMIN)

- Method: `GET`
- Path: `/records`
- Roles: `ANALYST`, `ADMIN`

Query params:

- `page` (default `1`)
- `limit` (default `10`, maximum `100`; larger values are reduced to `100`)
- `type` (`INCOME` or `EXPENSE`)
- `category` (string)

A negative `page` or `limit` returns `400`. `meta.limit` in the response shows the limit actually used.

Example:

```http
GET /api/records?page=1&limit=20&type=EXPENSE&category=Food
```

Success response: `200`

```json
{
  "error": false,
  "meta": {
    "total": 42,
    "page": 1,
    "limit": 20,
    "totalPages": 3
  },
  "data": [
    {
      "id": 8,
      "amount": "250",
      "type": "EXPENSE",
      "category": "Food",
      "date": "2026-04-03T00:00:00.000Z",
      "notes": "Groceries",
      "createdBy": {
        "email": "admin@example.com",
        "role": "ADMIN"
      }
    }
  ]
}
```

#### Get Record By ID (ANALYST, ADMIN)

- Method: `GET`
- Path: `/records/:id`
- Roles: `ANALYST`, `ADMIN`

Success response: `200`

```json
{
  "error": false,
  "data": {
    "id": 8,
    "amount": "250",
    "type": "EXPENSE",
    "category": "Food",
    "date": "2026-04-03T00:00:00.000Z",
    "notes": "Groceries",
    "createdBy": {
      "email": "admin@example.com",
      "role": "ADMIN"
    }
  }
}
```

#### Update Record (ADMIN)

- Method: `PUT`
- Path: `/records/:id`
- Roles: `ADMIN`

Body supports partial update of record fields. At least one valid field is required, otherwise the request returns `400`.

Request body example:

```json
{
  "amount": 300,
  "notes": "Updated amount"
}
```

Success response: `200`

```json
{
  "error": false,
  "message": "Record updated successfully",
  "data": {
    "id": 8,
    "amount": "300",
    "type": "EXPENSE",
    "category": "Food",
    "date": "2026-04-03T00:00:00.000Z",
    "notes": "Updated amount"
  }
}
```

#### Delete Record (ADMIN)

- Method: `DELETE`
- Path: `/records/:id`
- Roles: `ADMIN`

Response: `200`

```json
{
  "error": false,
  "message": "Record deleted successfully"
}
```

This is a soft delete: the record stays in the database with `deletedAt` set, and no longer appears in record or analytics responses.

---

### Analytics

All `/analytics` routes require a valid bearer token.

#### Dashboard Summary (VIEWER, ANALYST, ADMIN)

- Method: `GET`
- Path: `/analytics/summary`
- Roles: `VIEWER`, `ANALYST`, `ADMIN`

Response includes:

- `totalIncome`
- `totalExpenses`
- `netBalance`
- `expensesByCategory`
- `recentActivity` (latest 5 records)
- `monthlyTrends` (last 6 months)

Success response: `200`

```json
{
  "error": false,
  "data": {
    "totalIncome": 12000,
    "totalExpenses": 4500,
    "netBalance": 7500,
    "expensesByCategory": [
      { "category": "Food", "total": 1200 },
      { "category": "Rent", "total": 2500 }
    ],
    "recentActivity": [],
    "monthlyTrends": {
      "2025-11": { "income": 1000, "expense": 300 },
      "2025-12": { "income": 2000, "expense": 500 }
    }
  }
}
```

## Error Format

| Status | Meaning |
| --- | --- |
| `400` | Invalid input, malformed JSON, wrong email or password, or email already in use |
| `401` | Missing or invalid token, or the account is not active |
| `403` | Role not allowed, or login to an inactive account |
| `404` | Record not found |
| `500` | Unexpected server error |

Typical error response:

```json
{
  "error": true,
  "message": "Description of the error"
}
```

Validation errors return details:

```json
{
  "error": true,
  "message": "Validation failed",
  "details": [
    {
      "field": "amount",
      "message": "Amount must be greater than 0"
    }
  ]
}
```

## Prisma Commands

```bash
npx prisma migrate dev --name <migration_name>
npx prisma generate
npx prisma studio
```

## Known Implementation Notes

- Records and analytics queries filter on `FinancialRecord.deletedAt`, so all migrations must be applied before starting the server.
- There are no automated tests yet.
- CORS accepts requests from any origin, and login has no rate limiting. Address both before deploying to production.

## License

ISC
