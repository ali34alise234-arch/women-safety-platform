================================================
WOMEN SAFETY PLATFORM - EMAILJS FIX GUIDE
================================================

PROBLEM DIAGNOSIS:
- Emails go to EmailJS account owner instead of emergency contacts
- Root cause: EmailJS template "Send To" field is hardcoded

SOLUTION OVERVIEW:
1. Fix EmailJS template configuration
2. Enhanced frontend validation and logging
3. Backend already correct (no changes needed)

================================================
TASK 1: FIX YOUR EMAILJS TEMPLATE
================================================

STEPS:

1. Go to: https://dashboard.emailjs.com/admin

2. Click "Email Templates" (left sidebar)

3. Find your template (likely "Women Safety SOS" or similar)

4. OPEN THE TEMPLATE

5. Find the "TO" recipient field (NOT "FROM")

   CURRENTLY SHOWS: healthfit@gmail.com (or your email)
   
   MUST SHOW: {{to_email}}

6. CLICK EDIT and CHANGE:
   FROM: healthfit@gmail.com (or static value)
   TO:   {{to_email}}

7. Template variables available:
   {{to_email}} - recipient email (from frontend)
   {{to_name}} - recipient name (from frontend)
   {{user_name}} - sender name (current user)
   {{location}} - emergency location
   {{map_url}} - Google Maps link
   {{message}} - emergency message
   {{time}} - timestamp
   {{photo_url}} - emergency photo (if any)

8. SAVE TEMPLATE

9. TEST: Go to console and run:
   
   const result = await emailjs.send(
     'YOUR_SERVICE_ID',
     'YOUR_TEMPLATE_ID',
     {
       to_email: 'test@example.com',
       to_name: 'John Doe',
       user_name: 'Safety User',
       location: '123 Main St',
       map_url: 'https://maps.google.com',
       message: 'Test alert',
       time: new Date().toLocaleString()
     },
     'YOUR_USER_ID'
   );
   console.log(result);

================================================
TASK 2: VERIFY ENVIRONMENT VARIABLES
================================================

Frontend .env file must have (frontend/.env):

VITE_EMAILJS_SERVICE_ID=service_xxxxx
VITE_EMAILJS_TEMPLATE_ID=template_xxxxx
VITE_EMAILJS_USER_ID=user_xxxxx (or PUBLIC_KEY)

Restart frontend dev server after updating:
npm run dev

================================================
TASK 3: BACKEND CONFIGURATION (OPTIONAL)
================================================

Backend can also send emails via Django SMTP if configured.

Set in backend/.env:

EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USE_TLS=True
EMAIL_HOST_USER=your-email@gmail.com
EMAIL_HOST_PASSWORD=your-app-password (NOT regular password)
DEFAULT_FROM_EMAIL=Women Safety <your-email@gmail.com>

Get Gmail App Password:
1. Go to https://myaccount.google.com/apppasswords
2. Select Mail and Windows
3. Copy the 16-character password
4. Paste in EMAIL_HOST_PASSWORD

================================================
TESTING CHECKLIST
================================================

✅ EmailJS template "Send To" field = {{to_email}}
✅ Frontend .env has correct credentials
✅ User has at least 1 emergency contact with email
✅ User presses SOS
✅ Check console for logs (see below)
✅ Email arrives at emergency contact (not your EmailJS email)

================================================
TROUBLESHOOTING
================================================

Q: Still sending to EmailJS account email?
A: Template "Send To" is hardcoded. 
   Go to EmailJS dashboard → Edit template → Change "To:" field to {{to_email}}

Q: No email received?
A: - Check emergency contacts have .email field
   - Check browser console for JavaScript errors
   - Check backend logs: python manage.py logs

Q: 401 Unauthorized from EmailJS?
A: Check VITE_EMAILJS_USER_ID is correct in frontend/.env

Q: SMTP Error 535?
A: Gmail App Password is incorrect or 2FA not enabled.
   Create new App Password at myaccount.google.com/apppasswords

================================================
