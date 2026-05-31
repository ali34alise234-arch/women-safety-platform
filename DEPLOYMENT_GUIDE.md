# Women Safety Platform Deployment Guide

## Overview

This guide prepares the Women Safety Platform for production deployment using:

- Frontend: Vercel
- Backend: Render
- Database: PostgreSQL on Render

The repository contains a Django REST API backend in `backend/` and a React + Vite frontend in `frontend/`.

## Project Structure

- `backend/` — Django API, Channels, async WebSocket support
- `frontend/` — React + Tailwind application
- `render.yaml` — Render service and database manifest
- `vercel.json` — Vercel frontend deployment config
- `requirements.txt` — Python backend dependency manifest
- `build.sh` — backend build and static asset collection script
- `runtime.txt` — Python runtime declaration
- `backend/.env.example` — backend runtime variables
- `.env.example` — full project environment variable reference
- `.github/workflows/deploy.yml` — CI pipeline for build and deploy validation

## Production Environment Variables

### Backend (Render)

- `DJANGO_SECRET_KEY`
- `DJANGO_DEBUG=False`
- `DJANGO_ALLOWED_HOSTS`
- `DJANGO_CSRF_TRUSTED_ORIGINS`
- `CORS_ALLOWED_ORIGINS`
- `DATABASE_URL`
- `EMAIL_HOST`
- `EMAIL_PORT`
- `EMAIL_USE_TLS`
- `EMAIL_USE_SSL`
- `EMAIL_HOST_USER`
- `EMAIL_HOST_PASSWORD`
- `DEFAULT_FROM_EMAIL`
- `GOOGLE_MAPS_API_KEY`
- `WHATSAPP_ENABLED`
- `WHATSAPP_ACCOUNT_SID`
- `WHATSAPP_AUTH_TOKEN`
- `WHATSAPP_FROM_NUMBER`
- `WHATSAPP_DEFAULT_COUNTRY_CODE`
- `TWILIO_ACCOUNT_SID`
- `TWILIO_AUTH_TOKEN`
- `TWILIO_WHATSAPP_NUMBER`
- `REDIS_URL` (optional for Channels/mesh scaling)
- `DJANGO_SECURE_SSL_REDIRECT=True`
- `DJANGO_SESSION_COOKIE_SECURE=True`
- `DJANGO_CSRF_COOKIE_SECURE=True`
- `DJANGO_SECURE_HSTS_SECONDS=31536000`
- `DJANGO_ENV=production`

### Frontend (Vercel)

- `VITE_API_URL`
- `VITE_EMAILJS_SERVICE_ID`
- `VITE_EMAILJS_TEMPLATE_ID`
- `VITE_EMAILJS_PUBLIC_KEY`
- `VITE_EMAILJS_USER_ID` (legacy alias)

## Health Check

A new health endpoint was added at:

- `/api/health/`

It returns service and environment readiness metadata for Render health checks.

## Render Deployment

1. Connect the repo to Render.
2. Create a web service with `root: backend`.
3. Set:
   - `Build Command: bash build.sh`
   - `Start Command: daphne -b 0.0.0.0 -p $PORT safety_platform.asgi:application`
4. Attach the PostgreSQL database service.
5. Set environment variables using Render secrets.
6. Enable branch deploy on `main`.

## Vercel Deployment

1. Create a new Vercel project from this repo.
2. Set the root project to use `frontend/package.json`.
3. Use `vercel.json` for build configuration.
4. Add environment variables in Vercel:
   - `VITE_API_URL`
   - `VITE_EMAILJS_SERVICE_ID`
   - `VITE_EMAILJS_TEMPLATE_ID`
   - `VITE_EMAILJS_PUBLIC_KEY`

## GitHub Actions

- CI build validates frontend and backend builds.
- Frontend deploy is triggered via Vercel action.
- Backend deploy is validated by building and running Django checks.

## Static Files

- WhiteNoise is configured in Django for static file delivery.
- `STATIC_ROOT` is set to `backend/staticfiles`.
- `collectstatic` runs automatically during build.

## Security Configuration

- `DEBUG` is disabled in production.
- Secure cookie settings are enabled.
- CSRF trusted origins are configurable.
- CORS is restricted in production.
- Security headers are enforced via middleware.
- Rate limiting is enabled via middleware.
- JWT authentication is enforced for API routes.

## Deployment Validation

1. Verify `/api/health/` returns `200`.
2. Verify frontend build succeeds: `cd frontend && npm install && npm run build`.
3. Verify backend build succeeds: `cd backend && python -m pip install -r requirements.txt && python manage.py check --deploy`.
4. Validate the Render database connection with `DATABASE_URL`.
5. Validate Vercel frontend has `VITE_API_URL` pointing to Render backend.
