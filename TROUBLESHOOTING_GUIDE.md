# Deployment Troubleshooting Guide

## Backend Connection Errors

### Problem: Frontend shows "Unable to connect to the backend"
- Verify the Render backend is running and reachable.
- Confirm `VITE_API_URL` is set to `https://<backend-host>/api/` in Vercel.
- Test `/api/health/` directly from the browser.
- Confirm `DJANGO_ALLOWED_HOSTS` includes the backend hostname.

### Problem: `DATABASE_URL` connection fails
- Confirm the PostgreSQL database exists on Render.
- Verify the URL uses the correct user, password, host, port, and database.
- Ensure `sslmode=require` is present for managed PostgreSQL.

## Django Settings Errors

### Problem: `DisallowedHost` error
- Update `DJANGO_ALLOWED_HOSTS` to include the actual domain.
- Confirm the value is comma-separated without spaces.

### Problem: `CSRF verification failed`
- Add the frontend domain to `DJANGO_CSRF_TRUSTED_ORIGINS`.
- Confirm `CSRF_COOKIE_SECURE` is enabled in production.

## Static Files Problems

### Problem: Static assets are missing after deploy
- Ensure `python manage.py collectstatic --noinput` runs in the build.
- Confirm `WhiteNoiseMiddleware` is enabled in `MIDDLEWARE`.
- Verify `STATIC_ROOT` points to `backend/staticfiles`.

## EmailJS Issues

### Problem: EmailJS is not configured
- Set `VITE_EMAILJS_SERVICE_ID`, `VITE_EMAILJS_TEMPLATE_ID`, and `VITE_EMAILJS_PUBLIC_KEY`.
- Confirm the EmailJS template uses `{{to_email}}` for recipient addresses.

## Render and Vercel Setup

### Problem: Vercel build fails in monorepo
- Confirm `vercel.json` points to `frontend/package.json`.
- Ensure `@vercel/static-build` can see `frontend/dist`.

### Problem: Render fails to start
- Confirm the start command is `daphne -b 0.0.0.0 -p $PORT safety_platform.asgi:application`.
- Confirm `render.yaml` root is set to `backend`.

## General Checks

- Confirm secret values are stored in Vercel and Render, not in tracked files.
- Confirm the build script and runtime file are committed.
- Reload the frontend after backend host updates.
