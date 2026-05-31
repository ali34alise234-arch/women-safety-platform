## DEPLOYMENT CHECKLIST - Emergency Email Alerts System

### ✅ PRE-DEPLOYMENT VERIFICATION

Run the verification script:
```bash
bash verify_deployment.sh
```

---

## 📋 DEPLOYMENT CHECKLIST

### 1. CONFIGURATION SETUP

- [ ] **EmailJS Account**
  - [ ] Visit https://www.emailjs.com/
  - [ ] Create account or login
  - [ ] Add email service (Gmail/Outlook/etc)
  - [ ] Create email template with variables
  - [ ] Note Service ID, Template ID, Public Key

- [ ] **Frontend Environment**
  - [ ] Copy `frontend/.env.example` to `frontend/.env`
  - [ ] Update `VITE_EMAILJS_SERVICE_ID`
  - [ ] Update `VITE_EMAILJS_TEMPLATE_ID`
  - [ ] Update `VITE_EMAILJS_USER_ID`
  - [ ] Verify `VITE_API_URL` points to backend

- [ ] **Backend Environment**
  - [ ] Copy `backend/.env.example` to `backend/.env`
  - [ ] Set `EMAIL_HOST` (smtp.gmail.com for Gmail)
  - [ ] Set `EMAIL_HOST_USER` (your email)
  - [ ] Set `EMAIL_HOST_PASSWORD` (app password, not regular password)
  - [ ] Set `DEFAULT_FROM_EMAIL`
  - [ ] Set `DJANGO_SECRET_KEY` (use strong random key)
  - [ ] Set `DEBUG=False` for production
  - [ ] Set `ALLOWED_HOSTS` to your domain

### 2. DATABASE & MIGRATIONS

- [ ] **Run Migrations**
  ```bash
  cd backend
  python manage.py migrate
  ```

- [ ] **Verify Models**
  ```bash
  python manage.py check
  ```

- [ ] **Create Superuser (if needed)**
  ```bash
  python manage.py createsuperuser
  ```

### 3. FRONTEND BUILD & DEPLOYMENT

- [ ] **Install Dependencies**
  ```bash
  cd frontend
  npm install
  ```

- [ ] **Build for Production**
  ```bash
  npm run build
  ```

- [ ] **Verify Build Output**
  ```bash
  ls -la dist/
  ```

- [ ] **Deploy to Hosting**
  - [ ] Upload `frontend/dist/` to your web server
  - [ ] Configure web server to serve `index.html` for all routes
  - [ ] Enable GZIP compression
  - [ ] Set cache headers appropriately

### 4. BACKEND DEPLOYMENT

- [ ] **Collect Static Files**
  ```bash
  python manage.py collectstatic --noinput
  ```

- [ ] **Test Backend Locally**
  ```bash
  python manage.py runserver
  ```

- [ ] **Deploy Backend**
  - [ ] Push code to production server
  - [ ] Install Python dependencies: `pip install -r requirements.txt`
  - [ ] Run migrations: `python manage.py migrate`
  - [ ] Collect static files: `python manage.py collectstatic --noinput`
  - [ ] Start Gunicorn: `gunicorn safety_platform.wsgi:application`
  - [ ] Configure Nginx/Apache to reverse proxy to Gunicorn

### 5. HTTPS & SECURITY

- [ ] **Enable HTTPS**
  - [ ] Get SSL certificate (Let's Encrypt recommended)
  - [ ] Configure web server for HTTPS
  - [ ] Set `SECURE_SSL_REDIRECT = True` in settings.py
  - [ ] Set `SESSION_COOKIE_SECURE = True`
  - [ ] Set `CSRF_COOKIE_SECURE = True`

- [ ] **Security Headers**
  - [ ] Set `HSTS_SECONDS = 31536000`
  - [ ] Set `X_FRAME_OPTIONS = 'DENY'`
  - [ ] Set `SECURE_CONTENT_SECURITY_POLICY` headers

- [ ] **CORS Configuration**
  - [ ] Update `CORS_ALLOWED_ORIGINS` to production domain
  - [ ] Remove development domains from production

### 6. API ENDPOINTS CONFIGURATION

- [ ] **Verify API Endpoints**
  ```bash
  curl https://your-domain.com/api/contacts/ \
    -H "Authorization: Bearer {token}"
  ```

- [ ] **Test SOS Endpoint**
  ```bash
  curl -X POST https://your-domain.com/api/alerts/sos/ \
    -H "Authorization: Bearer {token}" \
    -H "Content-Type: application/json" \
    -d '{"message": "Test", "location": "0,0", "latitude": 0, "longitude": 0}'
  ```

### 7. EMAIL TESTING

- [ ] **Test SMTP Configuration**
  ```bash
  python manage.py shell
  >>> from django.core.mail import send_mail
  >>> send_mail('Test', 'Test message', 'from@example.com', ['to@example.com'])
  ```

- [ ] **Test EmailJS Integration**
  - [ ] Go to SOS page
  - [ ] Add test emergency contact with your email
  - [ ] Click EMERGENCY button
  - [ ] Check email within 30 seconds
  - [ ] Verify all template variables are populated

- [ ] **Test with Real Contacts**
  - [ ] Add 3-5 test emergency contacts
  - [ ] Trigger SOS
  - [ ] Verify all recipients receive email
  - [ ] Check email formatting and content

### 8. GEOLOCATION & GPS

- [ ] **Verify HTTPS Requirement**
  - [ ] Geolocation API only works on HTTPS
  - [ ] Test on mobile and desktop

- [ ] **Test Location Sharing**
  - [ ] Allow location permission
  - [ ] Verify GPS coordinates in alert
  - [ ] Verify Google Maps link is correct

### 9. MONITORING & LOGGING

- [ ] **Set Up Logging**
  - [ ] Configure Django logging
  - [ ] Send logs to centralized service (optional)
  - [ ] Monitor event logs in database

- [ ] **Set Up Monitoring**
  - [ ] Monitor API response times
  - [ ] Monitor email delivery rates
  - [ ] Set up alerts for failed SOS triggers
  - [ ] Track EventLog table for issues

- [ ] **Database Backup**
  - [ ] Set up automated backups
  - [ ] Test backup and restore process
  - [ ] Store backups securely

### 10. RATE LIMITING

- [ ] **Frontend Rate Limiting**
  - [ ] 30-second cooldown already implemented
  - [ ] Verify in browser console

- [ ] **Backend Rate Limiting (Recommended)**
  ```python
  # Add to settings.py
  REST_FRAMEWORK = {
      'DEFAULT_THROTTLE_CLASSES': [
          'rest_framework.throttling.AnonRateThrottle',
          'rest_framework.throttling.UserRateThrottle'
      ],
      'DEFAULT_THROTTLE_RATES': {
          'anon': '100/hour',
          'user': '1000/hour'
      }
  }
  ```

- [ ] **SOS Endpoint Rate Limiting**
  - [ ] Consider adding daily limit
  - [ ] Log all attempts

### 11. USER TESTING

- [ ] **Test Workflow**
  - [ ] Sign up new user
  - [ ] Add emergency contacts
  - [ ] Trigger SOS (test mode)
  - [ ] Verify email delivery
  - [ ] Check alert status
  - [ ] Test voice activation
  - [ ] Test on mobile device

- [ ] **Edge Cases**
  - [ ] Test with no emergency contacts
  - [ ] Test with invalid email addresses
  - [ ] Test without location permission
  - [ ] Test rapid SOS clicks (spam prevention)
  - [ ] Test offline behavior

### 12. DOCUMENTATION

- [ ] **Deploy Documentation**
  - [ ] EMERGENCY_ALERTS_README.md
  - [ ] EMERGENCY_ALERTS_GUIDE.md
  - [ ] EMAILJS_SETUP_GUIDE.md
  - [ ] CODE_EXAMPLES.md

- [ ] **Create User Guide**
  - [ ] How to add emergency contacts
  - [ ] How to trigger SOS
  - [ ] How to enable voice activation
  - [ ] Troubleshooting guide

- [ ] **Create Admin Guide**
  - [ ] How to monitor alerts
  - [ ] How to check event logs
  - [ ] How to troubleshoot issues
  - [ ] Maintenance procedures

### 13. POST-DEPLOYMENT

- [ ] **Verify Production System**
  - [ ] All pages load without errors
  - [ ] API endpoints respond correctly
  - [ ] Emails send to all contacts
  - [ ] Geolocation works
  - [ ] Database is secure

- [ ] **Monitor First Week**
  - [ ] Watch for errors in logs
  - [ ] Check email delivery rates
  - [ ] Monitor server performance
  - [ ] Collect user feedback

- [ ] **Final Sign-Off**
  - [ ] Security review complete
  - [ ] Performance acceptable
  - [ ] No critical issues
  - [ ] Ready for production use

---

## 🚨 EMERGENCY CONTACTS DURING DEPLOYMENT

### If Emergency Alerts Fail:

1. **Check EmailJS Dashboard**
   - Login to https://www.emailjs.com/
   - Check failed sends
   - Review error messages

2. **Check Application Logs**
   - SSH to server
   - Check application error logs
   - Look for email configuration errors

3. **Fallback to WhatsApp**
   - WhatsApp integration still works
   - Users can contact emergency numbers manually

4. **Contact Support**
   - Check EmailJS support
   - Review Django/Python logs
   - Check SMTP server status

---

## 📊 PRODUCTION METRICS TO MONITOR

- [ ] **Email Delivery Rate** (target: >95%)
- [ ] **SOS Response Time** (target: <2 seconds)
- [ ] **API Availability** (target: 99.9%)
- [ ] **Database Performance** (response times)
- [ ] **Error Rate** (target: <1%)
- [ ] **User Adoption** (active emergency contacts)

---

## 🔐 PRODUCTION SECURITY CHECKLIST

- [ ] HTTPS enabled with valid SSL certificate
- [ ] All sensitive credentials in environment variables
- [ ] Database credentials secure
- [ ] API keys not exposed in logs
- [ ] CORS properly configured
- [ ] Rate limiting enabled
- [ ] SQL injection prevention (Django ORM)
- [ ] CSRF protection enabled
- [ ] Clickjacking protection enabled
- [ ] XSS protection enabled
- [ ] Password reset secure
- [ ] Admin panel protected
- [ ] File uploads validated
- [ ] Database backups encrypted
- [ ] Access logs maintained

---

## ✅ DEPLOYMENT SIGN-OFF

- [ ] All checks completed
- [ ] No critical errors
- [ ] Documentation updated
- [ ] Team trained
- [ ] Deployment approved
- [ ] Ready to go live

**Deployed by**: ________________
**Date**: ________________
**Version**: 1.0.0 (Emergency Alerts)
**Environment**: Production

---

## 📞 POST-DEPLOYMENT SUPPORT

### First Week Monitoring
- Check logs daily
- Monitor email delivery
- Respond to user issues
- Track any bugs

### Monthly Review
- Review event logs
- Check delivery statistics
- Update documentation
- Plan improvements

### Quarterly Update
- Security audit
- Performance review
- User feedback analysis
- Feature planning

---

**For any issues or questions, refer to:**
1. EMERGENCY_ALERTS_README.md
2. EMERGENCY_ALERTS_GUIDE.md
3. CODE_EXAMPLES.md
4. Application logs
