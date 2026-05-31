# Women Safety Platform

A production-grade safety platform for modern women-first emergency response and monitoring. This repository contains a Django backend API and a React + Tailwind frontend.

## Tech stack

- Backend: Django + Django REST Framework
- Authentication: JWT
- Frontend: React, Vite, Tailwind CSS
- Database: PostgreSQL
- Real-time safety flows: SOS alerts, contacts, incidents, admin analytics

## Folder structure

- `backend/` — Django REST API server
- `frontend/` — React application with Tailwind UI

## Backend setup

1. Create Python environment:
   - `python -m venv .venv`
   - `source .venv/Scripts/activate` (Windows)
2. Install dependencies:
   - `pip install -r backend/requirements.txt`
3. Copy environment variables:
   - `cp backend/.env.example backend/.env`
4. Configure database values in `backend/.env`.
   - For local development, you can use SQLite by setting `DJANGO_DB_ENGINE=sqlite`.
   - To use PostgreSQL, set `DJANGO_DB_ENGINE=postgresql` and fill in `POSTGRES_DB`, `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_HOST`, and `POSTGRES_PORT`.
5. Run migrations:
   - `python backend/manage.py makemigrations`
   - `python backend/manage.py migrate`
6. Create a superuser:
   - `python backend/manage.py createsuperuser`
7. Run the server:
   - `python backend/manage.py runserver`

## Frontend setup

1. Change to the frontend folder:
   - `cd frontend`
2. Install dependencies:
   - `npm install`
3. Copy environment variables:
   - `cp .env.example .env`
   - Add `VITE_GOOGLE_MAPS_API_KEY` to `frontend/.env` if you want the Live Map page to use Google Maps.
4. Run the dev server:
   - `npm run dev`

## API endpoints

### Authentication

- `POST /api/auth/register/` — register a new user
- `POST /api/auth/verify-otp/` — verify OTP and activate account
- `POST /api/auth/login/` — log in and receive JWT tokens
- `POST /api/auth/refresh/` — refresh JWT token
- `POST /api/auth/resend-otp/` — resend email verification OTP
- `GET /api/auth/me/` — fetch authenticated user profile
- `PATCH /api/auth/theme/` — update theme preference

### Contacts

- `GET /api/contacts/` — list emergency contacts
- `POST /api/contacts/` — create emergency contact
- `PUT /api/contacts/:id/` — update contact
- `DELETE /api/contacts/:id/` — delete contact

### Alerts

- `GET /api/alerts/` — list user alerts
- `POST /api/alerts/sos/` — trigger SOS workflow

### Incidents

- `GET /api/incidents/` — list user incidents
- `POST /api/incidents/` — create incident report

### Admin

- `GET /api/admin/analytics/` — get system analytics
- `GET /api/admin/logs/` — get recent event logs

## Database schema

### Users

- `id`
- `name`
- `email`
- `password` (securely hashed)
- `phone`
- `theme`
- `is_verified`
- `created_at`

### EmergencyContacts

- `id`
- `user_id`
- `name`
- `phone`
- `email`
- `whatsapp`
- `created_at`

### Alerts

- `id`
- `user_id`
- `location`
- `map_url`
- `message`
- `status`
- `metadata`
- `created_at`

### Incidents

- `id`
- `user_id`
- `description`
- `media`
- `status`
- `created_at`

### EventLogs

- `id`
- `event_type`
- `user_id`
- `detail`
- `timestamp`

## Notes

- Frontend UI is built with reusable React components and responsive Tailwind design.
- Backend uses service layer separation and centralized middleware for security.
- Email and WhatsApp alert flows are demo-ready and log events through the backend.
