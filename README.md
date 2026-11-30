# Library Management System

A full-stack library application built with React, NestJS, TypeScript, PostgreSQL, and Prisma.
It supports catalog browsing, patron accounts, borrow requests, and study-space bookings.

## Project structure

- `api/` - NestJS REST API, Prisma schema, migrations, seed data, and Jest tests.
- `client/` - React and Vite patron and librarian interfaces.

## Requirements

- Node.js 18 or later
- PostgreSQL

## Setup

### API and database

```powershell
cd api
npm install
Copy-Item .env.example .env
```

Set `DATABASE_URL` to your PostgreSQL connection string. Add a `JWT_SECRET` entry with a
long, random value to `api/.env` (the API requires it); `PORT` is optional and defaults to
`3000`. Then generate the Prisma Client, apply migrations, and seed sample data:

```powershell
npx prisma generate
npx prisma migrate dev
npm run prisma:seed
```

Start the API:

```powershell
npm run start:dev
```

The API uses the `/api` prefix and defaults to `http://localhost:3000/api`.

### React client

In another terminal:

```powershell
cd client
npm install
Copy-Item .env.example .env
npm run dev
```

The client defaults to `http://localhost:5173`. Set `VITE_API_URL` in `client/.env` if the
API is hosted at a different URL.

## Features

### Catalog and accounts

- Public catalog with search, genre filtering, sorting, and book detail pages.
- Patron registration and login, JWT-protected routes, and a persistent reading list.
- Borrow requests submitted from the reading list.

### Borrowing and spaces

- Librarians can review borrow requests and approve, reject, mark overdue, or record returns.
- Available-copy counts are adjusted atomically when a loan is approved or returned.
- Late returns calculate fines using the pure `calculateFine` function.
- Patrons can reserve study spaces; overlapping active bookings are rejected by the API.
- Librarians can review all borrow requests and bookings in the `/admin` client page.

### Data model

Prisma models users, genres, books, reviews, borrow requests, study spaces, and bookings.
Books reference genres through a foreign key instead of duplicating genre names. This
normalization gives the genre a single source of truth and lets PostgreSQL enforce
referential integrity.

In a document database, a genre could be embedded in each book for convenient reads, but
changing a genre name would require updating multiple documents. A relational foreign key
keeps that shared data normalized and supports consistent joins and aggregations.

The seed script uses upserts so it can be run repeatedly. It creates five genres, sixteen
books, sample patron and librarian accounts, and two study spaces.

## API routes

All routes below are prefixed with `/api`.

| Method | Route | Access |
| --- | --- | --- |
| `GET` | `/books` and `/books/:id` | Public |
| `POST`, `PATCH`, `DELETE` | `/books` and `/books/:id` | Librarian |
| `GET` | `/genres` and `/genres/:id` | Public |
| `POST`, `PATCH`, `DELETE` | `/genres` and `/genres/:id` | Librarian |
| `POST` | `/auth/register`, `/auth/login` | Public |
| `GET` | `/users/profile` | Authenticated |
| `POST`, `GET` | `/borrow-requests` | Authenticated; patrons see their own |
| `PATCH` | `/borrow-requests/:id/status` | Librarian |
| `POST`, `GET` | `/bookings` | Authenticated; patrons see their own |
| `GET` | `/bookings/spaces` | Authenticated |
| `GET` | `/admin/borrow-requests`, `/admin/bookings` | Librarian |
| `PATCH` | `/admin/borrow-requests/:id` | Librarian |

The admin API requires a valid JWT and the `LIBRARIAN` role. The API also validates DTOs
and checks booking conflicts on the server.

## Tests and builds

From `api/`:

```powershell
npm test -- --runInBand
npm run build
```

From `client/`:

```powershell
npm run build
```
