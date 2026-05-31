/* 
=============================================================================
  WOMEN SAFETY PLATFORM - EMERGENCY EMAIL ALERTS IMPLEMENTATION GUIDE
=============================================================================

This document explains the complete emergency email alert system that has been
implemented to automatically notify emergency contacts when a user triggers SOS
or voice emergency detection.

=============================================================================
  1. OVERVIEW
=============================================================================

The system provides:
✓ Automatic email alerts to all saved emergency contacts
✓ Real-time GPS location with Google Maps live link
✓ Voice-triggered emergency detection
✓ WhatsApp integration for instant messaging
✓ Spam prevention mechanism (30-second cooldown)
✓ Comprehensive error handling and logging
✓ Multiple delivery channels (Email, WhatsApp)

=============================================================================
  2. HOW IT WORKS
=============================================================================

FLOW DIAGRAM:

  User Action (Click SOS / Say Emergency Keyword)
         ↓
  Check Spam Prevention (30-second cooldown)
         ↓
  Get Live GPS Location using Geolocation API
         ↓
  Generate Google Maps Live Location Link
         ↓
  Fetch All Saved Emergency Contacts from Database
         ↓
  Loop Through Each Contact with Email
         ↓
  Send Individual Email via EmailJS
         ↓
  Also Open WhatsApp for manual contact
         ↓
  Send SOS data to backend for logging
         ↓
  Show Success/Error Notification to User

=============================================================================
  3. FRONTEND IMPLEMENTATION
=============================================================================

FILES MODIFIED/CREATED:

A) NEW FILE: src/services/emergencyService.js
   ─────────────────────────────────────────
   Central service for managing emergency alerts
   
   Key Methods:
   
   • canSendAlert()
     - Checks if 30 seconds have passed since last alert
     - Prevents spam by blocking frequent alerts
     - Returns boolean
   
   • sendEmergencyAlerts(params)
     - Sends emails to all emergency contacts
     - params:
       {
         contacts: [...],           // Array of contact objects
         userData: {...},           // User info
         location: {...},           // Location coordinates
         mapUrl: string,            // Google Maps URL
         message: string,           // Emergency message
         photoUrl: string           // Optional live photo
       }
     - Returns: { success, failed, total, errors }
   
   • validateEmailJSConfig()
     - Ensures all EmailJS credentials are set
     - Throws error if any are missing
   
   • formatTimestamp(date)
     - Formats date for email display
     - Returns human-readable timestamp

B) MODIFIED: src/pages/SOSPage.jsx
   ──────────────────────────────
   Updated to use EmergencyService
   
   Key Updates:
   
   • Import: import EmergencyService from "../services/emergencyService"
   
   • Updated sendEmailJSAlert() function:
     - Uses EmergencyService.sendEmergencyAlerts()
     - Better error handling
     - Filters contacts with valid emails
     - Returns true if at least one email sent successfully
   
   • Updated sendSOS() function:
     - Added spam prevention check
     - Shows warning if cooldown not passed
     - Prevents duplicate alerts
   
   • Flow:
     1. Check if can send alert (cooldown check)
     2. Capture live photo (optional, best-effort)
     3. Build SOS payload
     4. Try WhatsApp alert (best-effort)
     5. Try EmailJS alert
     6. Send to backend for logging
     7. Show comprehensive status message

C) EXISTING: src/pages/ContactsPage.jsx
   ─────────────────────────────────────
   Users manage emergency contacts here
   - Add contacts with name, email, phone, WhatsApp
   - Delete contacts
   - View all saved contacts

=============================================================================
  4. EMAIL TEMPLATE VARIABLES
=============================================================================

When EmailJS sends an email, it uses these variables in the template:

Required Template Variables:
├─ {{to_email}}      → Recipient's email address
├─ {{to_name}}       → Recipient's name
├─ {{user_name}}     → User who triggered alert
├─ {{user_email}}    → User's email
├─ {{user_phone}}    → User's phone number
├─ {{location}}      → Location description (e.g., "40.7128, -74.0060")
├─ {{map_url}}       → Google Maps live link
├─ {{message}}       → Emergency alert message
├─ {{time}}          → Timestamp of alert
├─ {{latitude}}      → GPS latitude
├─ {{longitude}}     → GPS longitude
└─ {{photo_url}}     → Live photo URL (if captured)

EmailJS Template Setup:
1. Go to https://www.emailjs.com/
2. Create/edit your email template
3. Use {{variable_name}} syntax
4. Save template
5. Note the Template ID

=============================================================================
  5. BACKEND IMPLEMENTATION
=============================================================================

FILES INVOLVED:

A) apps/alerts/services.py
   ──────────────────────
   AlertService class handles:
   
   • send_email_alert(user, alert, contacts)
     - Sends SMTP emails to all contacts
     - Returns True if successful
     - Uses Django email configuration
   
   • get_user_contacts(user)
     - Fetches all emergency contacts from database
     - Returns EmergencyContact queryset
   
   • create_alert(user, validated_data)
     - Creates Alert record in database
     - Logs the event

B) apps/alerts/views.py
   ────────────────────
   SOSTriggerView handles:
   
   • POST /api/alerts/sos/
     - Receives SOS trigger request
     - Dispatches alert using AlertService
     - Returns alert with status
   
   • Response:
     {
       "alert": {...},           // Alert object
       "email_sent": boolean,    // Email delivery status
       "whatsapp_sent": boolean, // WhatsApp status
       "failure_details": {...}  // Detailed error info
     }

C) apps/contacts/models.py
   ──────────────────────
   EmergencyContact model:
   
   Fields:
   ├─ user (ForeignKey)    → Associated user
   ├─ name (CharField)     → Contact name
   ├─ phone (CharField)    → Phone number
   ├─ email (EmailField)   → Email address (for email alerts)
   ├─ whatsapp (CharField) → WhatsApp number
   └─ created_at (DateTime)→ Creation timestamp

D) apps/contacts/views.py
   ──────────────────────
   Contact management endpoints:
   
   • GET /api/contacts/     → List all contacts
   • POST /api/contacts/    → Create new contact
   • GET/PUT/DELETE /api/contacts/{id}/ → Update/Delete

=============================================================================
  6. CONFIGURATION
=============================================================================

ENVIRONMENT VARIABLES (frontend/.env):

  VITE_API_URL=http://localhost:8000/api/
  VITE_EMAILJS_SERVICE_ID=service_qsq3lj3
  VITE_EMAILJS_TEMPLATE_ID=template_ganzv3e
  VITE_EMAILJS_USER_ID=c96rSvlEBUwMFJwb6

EmailJS Setup Steps:

1. Create Account
   - Go to https://www.emailjs.com/
   - Sign up for free account

2. Add Email Service
   - Click "Add New Service"
   - Choose provider (Gmail, Outlook, etc.)
   - Connect your email

3. Create Email Template
   - Go to Email Templates
   - Create new template
   - Add subject and body with {{variable}} placeholders
   - Save and note the Template ID

4. Get Your IDs
   - Service ID: from Email Services section
   - Template ID: from Email Templates section
   - User ID: from Account > API Keys

5. Update .env
   - Copy these values to frontend/.env
   - Restart frontend dev server

6. Test
   - Go to SOS page
   - Add emergency contact with email
   - Click "Test" or trigger SOS
   - Check email for delivery

=============================================================================
  7. SPAM PREVENTION
=============================================================================

How It Works:

  • 30-second cooldown between alerts
  • Checked on frontend before sending
  • User gets warning message if cooldown active
  • Prevents accidental duplicate alerts
  • Shows remaining time in seconds

Code Location:
  - frontend/src/services/emergencyService.js
  - Lines: canSendAlert(), getAlertCooldownRemaining()
  
Usage in SOS:
  if (!EmergencyService.canSendAlert()) {
    // Show warning and return
  }

=============================================================================
  8. ERROR HANDLING
=============================================================================

Graceful Error Handling:

✓ Partial Failures
  - If some emails fail but others succeed
  - Alert is marked as "sent" (at least one success)
  - User sees partial success message
  - Failed contacts listed in error log

✓ All Failures
  - If all email deliveries fail
  - Alert is marked as "failed"
  - User sees error message with details
  - Backend falls back to SMTP if EmailJS fails

✓ Missing Contacts
  - If user has no emergency contacts
  - System shows error asking to add contacts
  - Prevents alert from being sent

✓ Configuration Errors
  - Missing EmailJS keys
  - Missing email addresses
  - Missing location data
  - Clear error messages guide users

Example Error Messages:
  → "No emergency contacts with email addresses found"
  → "EmailJS failed for 2 contacts: email1@test.com, email2@test.com"
  → "Email delivery failed. Email alerts are not configured"

=============================================================================
  9. TESTING
=============================================================================

Test Email Delivery:

1. Frontend Test (SOS Page)
   - Add emergency contact with email
   - Click "EMERGENCY" button
   - Check email inbox
   - Look for alert email

2. Backend Test Endpoint
   - POST to /api/alerts/test/email/
   - Body: { "to": "test@example.com" }
   - Sends test email via SMTP

3. Manual Test
   - Use curl or Postman
   - POST to /api/alerts/sos/
   - Include coordinates and message
   - Verify alert in database

Test Data:

  Contact:
  {
    "name": "Test Contact",
    "email": "test@example.com",
    "phone": "+1234567890",
    "whatsapp": "+1234567890"
  }

  SOS Payload:
  {
    "message": "🚨 Test emergency alert",
    "location": "40.7128, -74.0060",
    "latitude": 40.7128,
    "longitude": -74.0060,
    "map_url": "https://maps.google.com/?q=40.7128,-74.0060"
  }

=============================================================================
  10. PRODUCTION CONSIDERATIONS
=============================================================================

Before Deploying:

□ Email Configuration
  - Set up SMTP credentials in .env
  - Test email delivery from backend
  - Configure EMAIL_HOST, EMAIL_HOST_USER, EMAIL_HOST_PASSWORD
  
□ EmailJS
  - Verify service limits on your plan
  - Free tier: ~500 emails/month
  - Upgrade if needed for high volume
  
□ Geolocation
  - HTTPS required for production (browser security)
  - Request user permission
  - Handle location errors gracefully
  
□ Database
  - Ensure alerts and contacts tables exist
  - Run migrations: python manage.py migrate
  
□ Testing
  - Test with real emergency contacts
  - Verify email delivery
  - Test in actual browser (not incognito)
  - Test on mobile devices

□ Security
  - Store EmailJS keys securely
  - Use environment variables
  - Don't commit .env files
  - Rate limit SOS endpoint if needed

□ Monitoring
  - Check EventLog table for delivery status
  - Monitor email delivery rates
  - Watch for failed alerts
  - Set up alerts for failed SOS triggers

=============================================================================
  11. API ENDPOINTS
=============================================================================

SOS Trigger:
  POST /api/alerts/sos/
  Authorization: Bearer {token}
  Content-Type: application/json
  
  Request:
  {
    "message": string,
    "location": string (optional),
    "latitude": decimal (optional),
    "longitude": decimal (optional),
    "map_url": string (optional),
    "photo_url": string (optional),
    "capture_image": boolean,
    "emailjs_sent": boolean,
    "whatsapp_client_opened": boolean,
    "local_emergency_contact": string
  }
  
  Response:
  {
    "alert": {
      "id": number,
      "location": string,
      "message": string,
      "status": "sent" | "pending" | "failed",
      "created_at": datetime
    },
    "email_sent": boolean,
    "whatsapp_sent": boolean,
    "failure_details": {
      "email": string | null,
      "whatsapp": string | null
    }
  }

Emergency Contacts:
  GET /api/contacts/
  - List all contacts for user
  
  POST /api/contacts/
  - Create new contact
  
  GET /api/contacts/{id}/
  - Get specific contact
  
  PUT /api/contacts/{id}/
  - Update contact
  
  DELETE /api/contacts/{id}/
  - Delete contact

Test Email:
  POST /api/alerts/test/email/
  {
    "to": "test@example.com",
    "subject": "Test Subject",
    "message": "Test message"
  }

=============================================================================
  12. TROUBLESHOOTING
=============================================================================

Issue: Emails not sending
  → Check EmailJS configuration
  → Verify Service ID, Template ID, User ID
  → Check browser console for errors
  → Ensure contacts have email addresses
  → Test with /api/alerts/test/email/

Issue: Geolocation not working
  → Requires HTTPS in production
  → Check browser permissions
  → Ensure location services are enabled
  → Check browser console for errors

Issue: WhatsApp not opening
  → Check browser popup permissions
  → Verify phone number format
  → Try with international format (+country code)

Issue: Frontend errors
  → Check VITE_API_URL setting
  → Verify backend is running
  → Check network tab in DevTools
  → Look for CORS errors

Issue: Backend errors
  → Verify emergency contacts exist in database
  → Check database migrations ran
  → Verify alert model saved correctly
  → Check event logs for details

=============================================================================
  13. FUTURE ENHANCEMENTS
=============================================================================

Potential improvements:

□ SMS alerts via Twilio
□ Push notifications
□ Telegram integration
□ Slack notifications
□ Auto-escalation to emergency services
□ Alert history timeline
□ Contact location tracking
□ Group emergency alerts
□ Automated response templates
□ Alert confirmation by contacts

=============================================================================
  END OF DOCUMENTATION
=============================================================================
*/
