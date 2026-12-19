# Admit One - Event Ticket Booking System

A full-stack event ticket booking app built for the Incubyte TDD kata.
Users register, browse and search upcoming events, book tickets and cancel bookings.
Admins create, update and delete events and add seats.

- **Backend:** Django 5.2, Django REST Framework, SimpleJWT, django-filter, SQLite (file-backed)
- **Frontend:** React 19 (Vite), Tailwind CSS 4, React Router
- **Tests:** pytest + pytest-django (backend), Vitest + Testing Library (frontend)

## Project structure

```
event-ticket-booking/
├── backend/
│   ├── config/        settings, root URLs, domain-error handler
│   ├── accounts/      register + login (JWT)
│   ├── events/        Event model, CRUD, search filters, add-seats, seed_demo command
│   ├── bookings/      Booking model, services (book / cancel rules), endpoints
│   ├── conftest.py    shared fixtures
│   └── pytest.ini
├── frontend/
│   └── src/ api/ context/ components/ pages/ hooks/ utils/ test/
├── docs/              test reports, screenshots
└── prompts/           AI chat history (see below)
```

Design notes: business rules live in `bookings/services.py` and `events/services.py`
(views stay thin). Services raise `DomainError` subclasses; one exception handler turns them
into `{"detail": "..."}` responses, so the rules never depend on HTTP details.

## Run it locally

Prerequisites: Python 3.10+ and Node 18+.

### Backend

```bash
cd backend
python -m venv venv
source venv/bin/activate          # Windows: venv\Scripts\activate
pip install -r requirements.txt
python manage.py migrate
python manage.py seed_demo        # optional: demo users + 8 sample events
python manage.py runserver        # http://localhost:8000
```

`seed_demo` creates `admin / Admin@12345` (admin) and `demo / Demo@12345` (regular user).
To make your own admin instead: `python manage.py createsuperuser`.
Admins are users with `is_staff=True`; the register endpoint can never create one.

> **Upgrading from an earlier copy of this project?** The user model changed (unique emails, case-insensitive
> usernames), so delete `backend/db.sqlite3` and run `python manage.py migrate` again before starting.

### Frontend

```bash
cd frontend
npm install
npm run dev                       # http://localhost:5173
```

The dev server proxies `/api` to `http://localhost:8000`, so there is nothing to configure.
For a deployed API, copy `.env.example` to `.env` and set `VITE_API_URL`.

### Optional: PostgreSQL

Set `POSTGRES_DB` (plus `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_HOST`, `POSTGRES_PORT`)
and run `pip install "psycopg[binary]"`. Row locking in the booking service is only enforced
on PostgreSQL; SQLite serialises writes instead.

## API

All endpoints except register/login need `Authorization: Bearer <access token>`.

| Method | Path | Who | Purpose |
|---|---|---|---|
| POST | `/api/auth/register` | public | `{ "name", "email", "password" }` creates an account (username is generated; optional `username` accepted) |
| POST | `/api/auth/login` | public | `{ "username": <email or username>, "password" }` returns `access`, `refresh`, `user` |
| POST | `/api/auth/refresh` | public | New access token |
| GET | `/api/events` | user | Upcoming events (same filters as search) |
| POST | `/api/events` | admin | Create event |
| GET | `/api/events/search` | user | Filter by `q`, `name`, `venue`, `category`, `date_from`, `date_to`, `min_price`, `max_price` |
| GET / PUT / PATCH / DELETE | `/api/events/:id` | read: user, write: admin | Event detail / update / delete |
| POST | `/api/events/:id/add-seats` | admin | `{ "seats": 50 }` |
| POST | `/api/events/:id/book` | user | `{ "tickets": 2 }` |
| GET | `/api/bookings/me` | user | My bookings, newest first |
| POST | `/api/bookings/:id/cancel` | owner | Cancel a booking |

Admins can add `?include_past=true` to the list to also see events that already started.

### Business rules and where they are tested

| Rule | Enforced in | Tests |
|---|---|---|
| Unique event code (case-insensitive, also on update) | `EventSerializer.validate_code` + DB unique | `events/tests/test_event_api.py` |
| Tickets: whole number, >= 1, <= seats available; seats unchanged on error | `BookRequestSerializer` + `book_tickets` | `bookings/tests/test_booking.py` |
| Past events cannot be booked | `book_tickets` | `test_booking.py` |
| Booking stores user, event, tickets, total (price at booking time x tickets), time, status | `Booking` model, `book_tickets` | `test_booking.py` |
| Only the owner can cancel, only before the event starts, seats are returned, no double cancel | `cancel_booking` | `bookings/tests/test_cancel.py` |
| Add-seats is admin only and validated | `AddSeatsView` | `events/tests/test_add_seats.py` |

Error responses: business-rule errors return `{"detail": "..."}`; field validation errors return
`{"field": ["message"]}`. Status codes: 400 invalid, 401 not signed in, 403 not allowed,
404 not found, 409 already cancelled.

## Accounts and security

Sign-up is built the way a real product's is:

- **Name + email + password.** No username to invent; one is generated from the email (`swathi.k@x.com` -> `swathi.k`).
- **One account per email**, compared case-insensitively, enforced in the serializer *and* by a database constraint
  (so two simultaneous sign-ups cannot both succeed). Usernames are unique case-insensitively too.
- **Sign in with email or username**, in any letter case.
- **Password rules:** 8+ characters, not common, not all digits, and not too similar to the person's name, username or email.
- **Rate limiting:** register and login are limited to 20 requests per minute per IP (`429` afterwards) to slow down
  password guessing and sign-up spam.
- Wrong password and unknown account give the *same* `401`, so login does not reveal which emails are registered.
- Registration can never create an admin; only `createsuperuser`/`seed_demo` can.

Not included (would be the next steps for a production service): email verification, password reset by email,
social login, and account lockout / CAPTCHA.

## Tests

```bash
cd backend  && pytest        # 123 tests, coverage report included
cd frontend && npm test      # 21 tests
```

Latest results (full output in `docs/`):

- Backend: **123 passed**, **98% coverage** - [`docs/test-report-backend.txt`](docs/test-report-backend.txt)
- Frontend: **21 passed** - [`docs/test-report-frontend.txt`](docs/test-report-frontend.txt)

## Screenshots

> TODO before submitting: run the app and add screenshots to `docs/screenshots/`, then embed them here
> (sign in, events dashboard, filters, booking dialog, My bookings, admin page, mobile view).

## Going to production

The settings read configuration from environment variables (see `backend/.env.example`).
At minimum:

- `DJANGO_DEBUG=false` and a long random `DJANGO_SECRET_KEY` (the app refuses to start without one when debug is off)
- `DJANGO_ALLOWED_HOSTS` and `CORS_ALLOWED_ORIGINS` set to your real domains
- PostgreSQL via the `POSTGRES_*` variables
- Serve Django with a production server (e.g. `gunicorn config.wsgi`), put it behind HTTPS, and build the frontend with
  `npm run build` and `VITE_API_URL` pointing at the API
- Use a shared cache (e.g. Redis) so rate limits work across several server processes

## Trade-offs and known limitations

- Deleting an event also deletes its bookings (cascade). A production system would likely archive instead.
- Admins may edit `seats_available` directly via PUT; use *add seats* for the safe, locked increase.
- The JWT is kept in `localStorage` for simplicity; an httpOnly cookie is safer against XSS.
- No pagination; fine for the kata's scale.
- Event times are stored in UTC and shown in the viewer's local timezone.

## My AI Usage

> TODO: this section must be your own honest account. The text below states what is factually
> true of how this project was produced; edit it so it matches what *you* actually did, and
> add your own reflection. Be ready to discuss it in the interview.

**Tools used:** Claude (Anthropic) in a chat interface.

**How I used it:** *(edit to match reality)* Claude generated the Django backend, the pytest suite,
the React/Tailwind frontend and the seed command, based on the assessment PDF. I ran the
code locally, read through it, and ... *(describe what you reviewed, changed, debugged)*.

**Reflection:** *(write your own: what AI made faster, what you had to verify or fix,
what you would do differently)*

Co-author trailers are on every commit that used AI output, and the complete unedited chat
history is in `prompts/`.
