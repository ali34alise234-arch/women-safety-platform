# Production Deployment Checklist

## Backend

- [ ] `DJANGO_DEBUG=False` in production
- [ ] `DJANGO_SECRET_KEY` is set and strong
- [ ] `DJANGO_ALLOWED_HOSTS` contains production hostnames
- [ ] `DATABASE_URL` points to Render PostgreSQL
- [ ] `EMAIL_HOST_USER` and `EMAIL_HOST_PASSWORD` are configured
- [ ] `CORS_ALLOWED_ORIGINS` contains frontend URL(s)
- [ ] `CSRF_TRUSTED_ORIGINS` contains frontend URL(s)
- [ ] `SECURE_SSL_REDIRECT=True` is enabled
- [ ] Secure cookie flags are enabled
- [ ] `STATIC_ROOT` is configured and collectstatic runs
- [ ] WhiteNoise is installed and configured
- [ ] Health endpoint `/api/health/` is available
- [ ] Redis configured for Channels if using WebSockets at scale

## Frontend

- [ ] `VITE_API_URL` points to backend API
- [ ] `VITE_EMAILJS_SERVICE_ID` is set
- [ ] `VITE_EMAILJS_TEMPLATE_ID` is set
- [ ] `VITE_EMAILJS_PUBLIC_KEY` or `VITE_EMAILJS_USER_ID` is set
- [ ] `npm run build` succeeds
- [ ] `vercel.json` is present for Vercel deployment

## CI / Deployment

- [ ] GitHub Actions pipeline exists
- [ ] Render manifest `render.yaml` exists
- [ ] Build script `build.sh` works
- [ ] Runtime file `runtime.txt` is present
- [ ] Production docs and troubleshooting docs are available

## Security

- [ ] Security headers are enabled
- [ ] Rate limiting middleware is active
- [ ] CSRF protection is enabled
- [ ] JWT authentication is enforced in DRF
- [ ] Sensitive keys are not committed
- [ ] Environment variables are stored in Render/Vercel secret storage
