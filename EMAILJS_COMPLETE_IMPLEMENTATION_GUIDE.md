======================================================================
WOMEN SAFETY PLATFORM - COMPLETE EMAILJS FIX IMPLEMENTATION
======================================================================

OVERVIEW:
This guide fixes the emergency email system so emails are sent ONLY to
user's emergency contacts, NOT to the EmailJS account owner.

======================================================================
PART 1: FIX EMAILJS TEMPLATE (MOST IMPORTANT!)
======================================================================

This is the ROOT CAUSE of emails going to the wrong recipient.

STEPS:

1. Go to EmailJS Dashboard:
   https://dashboard.emailjs.com/admin

2. Click "Email Templates" in left sidebar

3. Find your Women Safety Platform template
   (Usually named "Women Safety SOS" or similar)

4. OPEN THE TEMPLATE FOR EDITING

5. Look for the "TO:" field
   ⚠️  CRITICAL: This should NOT be a static email!
   WRONG: healthfit@gmail.com
   RIGHT: {{to_email}}

6. CHANGE THE "TO:" FIELD:
   a) Click the "TO:" input field
   b) CLEAR any hardcoded email
   c) TYPE: {{to_email}}
   d) PRESS SAVE

7. VERIFY template variables are available:
   {{to_email}} - recipient email (passed from frontend)
   {{to_name}} - recipient name (passed from frontend)
   {{user_name}} - SOS sender name
   {{location}} - emergency location
   {{map_url}} - Google Maps link
   {{message}} - emergency message
   {{time}} - alert timestamp

8. SAVE THE TEMPLATE

SCREENSHOT GUIDE:
- To field should show: {{to_email}}
- Name field can show: {{to_name}}
- Subject line: Emergency Alert from {{user_name}}

======================================================================
PART 2: UPDATE FRONTEND ENVIRONMENT VARIABLES
======================================================================

LOCATION: frontend/.env

FILE CONTENT:

VITE_API_URL=http://localhost:8000/api/
VITE_EMAILJS_SERVICE_ID=service_xxxxxxxxx
VITE_EMAILJS_TEMPLATE_ID=template_xxxxxxxxx
VITE_EMAILJS_USER_ID=user_xxxxxxxxx

WHERE TO GET THESE:
1. Log in to https://dashboard.emailjs.com/admin
2. Click "Account" → Find credentials
3. Copy each ID to the corresponding VITE_ variable

IMPORTANT:
- Do NOT commit these credentials to GitHub
- Add frontend/.env to .gitignore
- Each developer should have their own credentials

AFTER UPDATING:
1. Save the file
2. Restart frontend dev server:
   npm run dev

======================================================================
PART 3: BACKEND SETUP (OPTIONAL FOR EMAIL SENDING)
======================================================================

Backend can also send emails via Django SMTP.

LOCATION: backend/.env

ADD THESE LINES:

EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USE_TLS=True
EMAIL_HOST_USER=your-email@gmail.com
EMAIL_HOST_PASSWORD=xxxx-xxxx-xxxx-xxxx
DEFAULT_FROM_EMAIL=Women Safety <your-email@gmail.com>

GETTING GMAIL APP PASSWORD:
1. Enable 2-Factor Authentication on your Gmail account
2. Go to https://myaccount.google.com/apppasswords
3. Select "Mail" and "Windows"
4. Google generates a 16-character password
5. Copy this to EMAIL_HOST_PASSWORD

WHY NOT YOUR REGULAR PASSWORD:
- Gmail doesn't allow your regular password with apps
- App passwords are more secure and temporary
- This is best practice for production

======================================================================
PART 4: VERIFY FRONTEND CODE (ALREADY FIXED)
======================================================================

The frontend code in emergencyService.js has been updated with:

✅ Dynamic recipient email (to_email)
✅ Contact validation
✅ Duplicate email removal
✅ Comprehensive debug logging
✅ Error handling
✅ Retry logic

FILE: frontend/src/services/emergencyService.js

KEY IMPROVEMENTS:
- Validates each email format
- Removes duplicate recipients
- Logs every step (check browser console)
- Handles failures gracefully
- Continues sending even if some emails fail

======================================================================
PART 5: TESTING THE SYSTEM
======================================================================

QUICK TEST (2 minutes):

1. Add an emergency contact with YOUR email:
   - Profile → Add Emergency Contact
   - Name: "Test"
   - Email: your-email@gmail.com

2. Open browser console (F12 → Console tab)

3. Run this command:
   
   const { debugEmailJS } = await import('./services/debugEmailJS.js');
   await debugEmailJS.fullDiagnostic(userContacts, currentUser);

4. Check for errors in console output

5. Check your email inbox (wait 1-2 minutes)

EXPECTED OUTPUT:
- Console shows "✅ Configuration valid"
- Console shows "✅ Valid contacts: 1/1"
- Test email arrives at your email
- Console shows "✅ Test email sent successfully"

FULL SOS TEST (5 minutes):

1. Add multiple emergency contacts:
   - friend@gmail.com
   - family@gmail.com
   - office@gmail.com

2. Open browser console (F12)

3. Go to SOS page

4. Press SOS button

5. Watch console for logs:
   - "[timestamp] [EmailJS-INFO] 🚨 Starting emergency alert..."
   - "[timestamp] [EmailJS-DEBUG] Sending to X contact(s)..."
   - "[timestamp] [EmailJS-DEBUG] ✅ Email sent to friend@gmail.com"

6. Check emails arrived at all 3 addresses (not your EmailJS email!)

======================================================================
PART 6: DEBUGGING CONSOLE COMMANDS
======================================================================

Open browser console (F12) and paste these commands:

# Check configuration
debugEmailJS.checkConfig()

# Quick health check
debugEmailJS.healthCheck()

# Validate contacts
debugEmailJS.checkContacts(userContacts)

# Send test email
await debugEmailJS.sendTestEmail('test@gmail.com', currentUser)

# Simulate SOS alert
await debugEmailJS.simulateSOSAlert(
  userContacts,
  currentUser,
  {
    formatted: "123 Main St, City",
    latitude: "40.7128",
    longitude: "-74.0060"
  }
)

# Full diagnostic
await debugEmailJS.fullDiagnostic(userContacts, currentUser)

# Show help
debugEmailJS.help()

======================================================================
PART 7: TROUBLESHOOTING
======================================================================

PROBLEM 1: "VITE_EMAILJS_SERVICE_ID not configured"
CAUSE: Missing environment variable
FIX:
  1. Check frontend/.env exists
  2. Add VITE_EMAILJS_SERVICE_ID=your_service_id
  3. Restart frontend: npm run dev

PROBLEM 2: "No emergency contacts found"
CAUSE: User has no email contacts
FIX:
  1. Add emergency contact with email
  2. Profile → "Add Emergency Contact"
  3. Include email address

PROBLEM 3: "Email not received"
CAUSE: Multiple possible reasons
FIX:
  1. Check spam/junk folder
  2. Wait 1-2 minutes (email delivery delay)
  3. Verify contact email is correct
  4. Check EmailJS template "TO:" is {{to_email}}
  5. Check browser console for JavaScript errors

PROBLEM 4: "401 Unauthorized from EmailJS"
CAUSE: Invalid credentials
FIX:
  1. Double-check VITE_EMAILJS_USER_ID
  2. Verify it matches EmailJS dashboard
  3. Restart frontend: npm run dev

PROBLEM 5: "Emails still going to EmailJS account email"
CAUSE: Template "TO:" field is hardcoded
FIX:
  1. Go to EmailJS dashboard
  2. Edit template
  3. Change "TO:" field from email to {{to_email}}
  4. Save template
  5. Test again

======================================================================
PART 8: PRODUCTION CHECKLIST
======================================================================

Before deploying to production:

FRONTEND:
☐ frontend/.env has all VITE_EMAILJS_* variables
☐ frontend/.env is in .gitignore (NOT in git)
☐ emergencyService.js has debug logging
☐ Browser console shows proper logs
☐ Test SOS alert works with real contacts

BACKEND:
☐ backend/.env has EMAIL_HOST settings (optional)
☐ backend/.env is in .gitignore (NOT in git)
☐ Gmail 2FA is enabled
☐ Gmail App Password is created and set
☐ Database has test emergency contacts

EMAILJS:
☐ Template "TO:" field is {{to_email}} (NOT hardcoded)
☐ Template has all required variables
☐ Template subject and body are appropriate
☐ Sender email is set correctly

TESTING:
☐ Test with 1 contact → email received
☐ Test with 3 contacts → all 3 emails received
☐ Test with invalid email → graceful failure
☐ Check console logs are informative
☐ Check emails never go to EmailJS account

======================================================================
PART 9: PRODUCTION DEPLOYMENT STEPS
======================================================================

1. Fix EmailJS template (Part 1)
2. Update frontend/.env (Part 2)
3. Run npm run build
4. Deploy frontend build
5. Test in production:
   - Add test contact with email
   - Trigger SOS
   - Verify email received (not to EmailJS owner)
6. Remove test contacts
7. Go live!

======================================================================
PART 10: MONITORING & LOGS
======================================================================

After deployment, monitor:

FRONTEND (Browser Console):
- Watch for "[EmailJS-ERROR]" messages
- Check delivery status in console
- Monitor response times

BACKEND (Django Logs):
- Monitor email send attempts
- Check SMTP connection status
- Track delivery failures

EMAILJS DASHBOARD:
- Check template usage
- Monitor API calls
- Review error rates

RECOMMENDED MONITORING:
1. Set up error logging to Sentry
2. Monitor email delivery rates
3. Alert on SMTP failures
4. Track EmailJS API errors

======================================================================
SUPPORT CONTACT
======================================================================

If issues persist:
1. Check console output (debugEmailJS commands)
2. Verify all environment variables are set
3. Test with debugEmailJS.fullDiagnostic()
4. Check template "TO:" field is {{to_email}}
5. Review this guide completely before asking for help

======================================================================
