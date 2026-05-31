/*
=============================================================================
  EMERGENCY ALERTS - CODE EXAMPLES & QUICK REFERENCE
=============================================================================

This file contains code examples and quick reference for developers
integrating or extending the emergency alert system.

=============================================================================
  1. SENDING AN EMERGENCY ALERT (Frontend)
=============================================================================

MANUAL TRIGGER:

import EmergencyService from '../services/emergencyService';

async function handleEmergencySOS() {
  try {
    // Check spam prevention
    if (!EmergencyService.canSendAlert()) {
      const remaining = Math.ceil(EmergencyService.getAlertCooldownRemaining() / 1000);
      alert(`Wait ${remaining} seconds before next alert`);
      return;
    }

    // Prepare data
    const result = await EmergencyService.sendEmergencyAlerts({
      contacts: emergencyContacts,  // From backend
      userData: {
        name: currentUser.name,
        email: currentUser.email,
        phone: currentUser.phone,
      },
      location: {
        formatted: "40.7128, -74.0060",
        latitude: 40.7128,
        longitude: -74.0060,
      },
      mapUrl: "https://maps.google.com/?q=40.7128,-74.0060",
      message: "🚨 Emergency Alert! Immediate help needed!",
      photoUrl: "https://example.com/photo.jpg",
    });

    // Handle result
    if (result.success > 0) {
      console.log(`Sent to ${result.success} contacts`);
      if (result.failed > 0) {
        console.warn(`Failed to send to ${result.failed} contacts:`, result.errors);
      }
    } else {
      console.error("All deliveries failed:", result.errors);
    }
  } catch (error) {
    console.error("Emergency alert failed:", error);
  }
}

=============================================================================
  2. FETCHING EMERGENCY CONTACTS (API)
=============================================================================

BACKEND - Get User's Contacts:

GET /api/contacts/
Authorization: Bearer {token}

Response:
[
  {
    "id": 1,
    "name": "Mom",
    "email": "mom@example.com",
    "phone": "+92-1234-567890",
    "whatsapp": "+92-1234-567890",
    "created_at": "2024-01-15T10:30:00Z"
  },
  {
    "id": 2,
    "name": "Best Friend",
    "email": "friend@example.com",
    "phone": "+92-9876-543210",
    "whatsapp": "+92-9876-543210",
    "created_at": "2024-01-20T15:45:00Z"
  }
]

FRONTEND - Load Contacts:

import { contactsApi } from '../services/api';

async function loadEmergencyContacts() {
  try {
    const response = await contactsApi.list();
    const contacts = response.data;
    
    // Filter contacts with emails
    const emailContacts = contacts.filter(c => c.email);
    console.log(`Found ${emailContacts.length} contacts with emails`);
    
    return emailContacts;
  } catch (error) {
    console.error("Failed to load contacts:", error);
    return [];
  }
}

=============================================================================
  3. ADDING NEW EMERGENCY CONTACT (API)
=============================================================================

FRONTEND - Create Contact:

import { contactsApi } from '../services/api';

async function addEmergencyContact(contactData) {
  try {
    const response = await contactsApi.create({
      name: "Sarah Johnson",
      email: "sarah@example.com",
      phone: "+92-1234-567890",
      whatsapp: "+92-1234-567890",
    });
    
    console.log("Contact created:", response.data);
    return response.data;
  } catch (error) {
    if (error.response?.data?.email) {
      console.error("Invalid email:", error.response.data.email[0]);
    } else {
      console.error("Failed to create contact:", error.message);
    }
    throw error;
  }
}

API REQUEST:

POST /api/contacts/
Authorization: Bearer {token}
Content-Type: application/json

{
  "name": "Sarah Johnson",
  "email": "sarah@example.com",
  "phone": "+92-1234-567890",
  "whatsapp": "+92-1234-567890"
}

API RESPONSE:

{
  "id": 3,
  "name": "Sarah Johnson",
  "email": "sarah@example.com",
  "phone": "+92-1234-567890",
  "whatsapp": "+92-1234-567890",
  "created_at": "2024-05-21T12:00:00Z"
}

=============================================================================
  4. TRIGGERING SOS FROM BACKEND
=============================================================================

USING ALERT SERVICE (Python):

from apps.alerts.services import AlertService
from apps.alerts.models import Alert
from apps.contacts.models import EmergencyContact

def trigger_emergency_alert(user):
    # Create alert record
    alert = AlertService.create_alert(
        user,
        {
            "location": "40.7128, -74.0060",
            "latitude": 40.7128,
            "longitude": -74.0060,
            "map_url": "https://maps.google.com/?q=40.7128,-74.0060",
            "location_link": "https://maps.google.com/?q=40.7128,-74.0060",
            "message": "🚨 Emergency Alert! Immediate help needed!",
            "metadata": {
                "source": "voice_trigger",
                "device": "mobile",
            }
        }
    )
    
    # Get emergency contacts
    contacts = AlertService.get_user_contacts(user)
    
    # Send emails
    email_success = AlertService.send_email_alert(user, alert, contacts)
    
    # Send WhatsApp
    whatsapp_success = AlertService.send_whatsapp_alert(user, alert, contacts)
    
    # Update alert status
    if email_success or whatsapp_success:
        alert.status = "sent"
    else:
        alert.status = "failed"
    alert.save()
    
    return {
        "alert_id": alert.id,
        "email_sent": email_success,
        "whatsapp_sent": whatsapp_success,
    }

=============================================================================
  5. SPAM PREVENTION CHECK
=============================================================================

FRONTEND - Prevent Duplicate Alerts:

import EmergencyService from '../services/emergencyService';

function handleSOSClick() {
  // Check if allowed to send alert
  if (!EmergencyService.canSendAlert()) {
    const remainingMs = EmergencyService.getAlertCooldownRemaining();
    const remainingSecs = Math.ceil(remainingMs / 1000);
    
    showWarning(`Please wait ${remainingSecs} seconds before next alert`);
    return;
  }
  
  // Allowed to send - proceed with alert
  sendEmergencySOS();
}

COOLDOWN SETTINGS (in emergencyService.js):

const ALERT_COOLDOWN_MS = 30000;  // 30 seconds
// Increase to 60000 for 1 minute, etc.

=============================================================================
  6. ERROR HANDLING EXAMPLES
=============================================================================

HANDLING PARTIAL FAILURES:

async function sendAlertWithFallback() {
  try {
    const result = await EmergencyService.sendEmergencyAlerts(params);
    
    if (result.success === 0) {
      // All failed - show error
      throw new Error(`All emails failed: ${result.errors.join(', ')}`);
    }
    
    if (result.failed > 0) {
      // Some failed - warn but continue
      console.warn(
        `Alert sent to ${result.success}/${result.total} contacts. ` +
        `Failed: ${result.errors.join(', ')}`
      );
    }
    
    // At least one succeeded - show success
    return true;
    
  } catch (error) {
    console.error("Emergency alert failed:", error.message);
    // Fall back to backend email system
    return await contactBackendSOS();
  }
}

VALIDATION BEFORE SENDING:

function validateBeforeSending(contacts, userData) {
  const errors = [];
  
  // Check contacts
  if (!contacts || contacts.length === 0) {
    errors.push("No emergency contacts found");
  }
  
  // Check emails
  const emailContacts = contacts.filter(c => c.email);
  if (emailContacts.length === 0) {
    errors.push("No contacts with email addresses");
  }
  
  // Check user data
  if (!userData.name) errors.push("User name is required");
  if (!userData.email) errors.push("User email is required");
  
  // Check location
  if (!userData.location || (!userData.location.latitude && !userData.location.longitude)) {
    errors.push("Location data is required");
  }
  
  // Return validation result
  if (errors.length > 0) {
    throw new Error(`Validation failed: ${errors.join('; ')}`);
  }
  
  return true;
}

=============================================================================
  7. EVENT LOGGING
=============================================================================

BACKEND - Log Emergency Events:

from apps.alerts.services import AlertService

# Log SOS trigger
AlertService.log_event(user, "sos_triggered", "User clicked emergency button")

# Log email sent
AlertService.log_event(user, "email_sent", f"Alert sent to {len(contacts)} recipients")

# Log email failed
AlertService.log_event(user, "email_failed", f"SMTP error: {error_message}")

# Log WhatsApp sent
AlertService.log_event(user, "whatsapp_sent", f"WhatsApp sent to {count} contacts")

# View logs
logs = EventLog.objects.filter(user=user).order_by('-timestamp')[:50]
for log in logs:
    print(f"{log.timestamp}: {log.event_type} - {log.detail}")

FRONTEND - Check Delivery Status:

async function checkAlertStatus(alertId) {
  try {
    const response = await alertApi.list();
    const alert = response.data.find(a => a.id === alertId);
    
    if (!alert) {
      console.log("Alert not found");
      return null;
    }
    
    switch(alert.status) {
      case 'sent':
        console.log("✓ Alert successfully sent");
        break;
      case 'pending':
        console.log("⏳ Alert is pending");
        break;
      case 'failed':
        console.log("✗ Alert failed to send");
        break;
    }
    
    return alert;
  } catch (error) {
    console.error("Failed to check alert status:", error);
  }
}

=============================================================================
  8. CUSTOM EMAIL TEMPLATE
=============================================================================

HOW TO USE CUSTOM TEMPLATE:

// In EmergencyService.sendEmergencyAlerts()
// Modify the baseParams object with your custom variables

const baseParams = {
  // Standard variables
  user_name: userData.name,
  user_email: userData.email,
  user_phone: userData.phone,
  location: location.formatted,
  map_url: mapUrl,
  message: message,
  time: timestamp,
  
  // Add custom variables for your template
  custom_field_1: "custom_value",
  emergency_level: "high",
  responder_instructions: "Call 911 and provide the location link",
};

EMAILJS TEMPLATE USAGE:

Subject: Emergency Alert from {{user_name}}

Body:
Person in danger: {{user_name}}
Email: {{user_email}}
Phone: {{user_phone}}
Location: {{location}}
Link: {{map_url}}
Time: {{time}}
Custom: {{custom_field_1}}
Level: {{emergency_level}}
Instructions: {{responder_instructions}}

=============================================================================
  9. TESTING THE SYSTEM
=============================================================================

UNIT TEST EXAMPLE (Jest):

import EmergencyService from '../services/emergencyService';

describe('EmergencyService', () => {
  test('should prevent duplicate alerts within cooldown', () => {
    expect(EmergencyService.canSendAlert()).toBe(true);
    expect(EmergencyService.canSendAlert()).toBe(false);
    
    // Wait 30+ seconds
    jest.advanceTimersByTime(31000);
    expect(EmergencyService.canSendAlert()).toBe(true);
  });

  test('should validate EmailJS configuration', () => {
    expect(() => {
      EmergencyService.validateEmailJSConfig();
    }).not.toThrow();
  });

  test('should format timestamp correctly', () => {
    const date = new Date('2024-01-15T10:30:00Z');
    const formatted = EmergencyService.formatTimestamp(date);
    expect(formatted).toContain('2024');
    expect(formatted).toContain('Jan');
  });

  test('should send to multiple contacts', async () => {
    const result = await EmergencyService.sendEmergencyAlerts({
      contacts: [
        { email: 'contact1@example.com', name: 'Contact 1' },
        { email: 'contact2@example.com', name: 'Contact 2' },
      ],
      userData: { name: 'Test User', email: 'user@example.com', phone: '123' },
      location: { formatted: '0,0', latitude: 0, longitude: 0 },
      mapUrl: 'https://example.com',
      message: 'Test',
    });

    expect(result.total).toBe(2);
    expect(result.success + result.failed).toBe(2);
  });
});

=============================================================================
  10. INTEGRATION CHECKLIST
=============================================================================

Before deploying to production:

FRONTEND:
□ Add VITE_EMAILJS_* variables to .env
□ Test SOS button triggering emails
□ Test voice recognition trigger
□ Test geolocation on mobile
□ Test with multiple emergency contacts
□ Verify error messages display correctly
□ Test spam prevention (30-second cooldown)
□ Verify "Add Contact" page works
□ Test in HTTPS (required for geolocation)

BACKEND:
□ Run migrations: python manage.py migrate
□ Configure email credentials in .env
□ Test SMTP email sending
□ Test alert creation and storage
□ Verify contacts are fetched correctly
□ Check event logging works
□ Test with/without contacts
□ Load test with multiple alerts
□ Verify database indexes on alerts table

DEPLOYMENT:
□ Update production .env with real EmailJS keys
□ Update production domain in CORS settings
□ Enable HTTPS on production (geolocation requirement)
□ Set up email server credentials
□ Configure rate limiting on SOS endpoint
□ Set up monitoring for failed alerts
□ Create incident response procedure
□ Train support team on alert status

=============================================================================
  11. PERFORMANCE NOTES
=============================================================================

EMAIL SENDING LIMITS:

EmailJS Free Tier:
- 200 emails per month (per service)
- Email rate: ~1 email per second
- If you have 10 emergency contacts and 20 users trigger SOS:
  → 200 emails/month ÷ 20 alerts = 10 emails per alert max

EmailJS Paid:
- 1,000+ emails per month
- Higher rate limits
- Recommended for production

OPTIMIZATION TIPS:

1. Batch contacts if too many
   ✓ Send to top 5 most important contacts only
   ✓ Add contact priority field
   ✓ Only send to those with "primary" flag

2. Reduce request frequency
   ✓ Already have 30-second cooldown
   ✓ Could increase to 60 seconds if needed
   ✓ Add daily limit (e.g., max 5 alerts per day)

3. Cache contacts list
   ✓ Frontend: Cache for 5 minutes
   ✓ Backend: Database index on user_id

4. Parallel sending
   ✓ Already using Promise.all()
   ✓ EmailJS handles parallelization
   ✓ No further optimization needed

=============================================================================
  12. SECURITY CONSIDERATIONS
=============================================================================

API SECURITY:

1. Always use HTTPS in production
   ✓ Required for geolocation API
   ✓ Required for secure credential transmission

2. Validate all inputs
   ✓ Check email formats
   ✓ Verify latitude/longitude ranges
   ✓ Limit message length

3. Rate limit SOS endpoint
   ✓ Already have 30-second frontend cooldown
   ✓ Add backend rate limiting:
     
     from django.views.decorators.cache import cache_page
     
     class SOSTriggerView(APIView):
         @cache_page(30)  # 30-second rate limit
         def post(self, request):
             ...

4. Protect EmailJS credentials
   ✓ Never commit .env files
   ✓ Use environment variables only
   ✓ Consider using backend proxy for EmailJS
     (if high security required)

5. Audit trail
   ✓ Log all SOS triggers
   ✓ Log email deliveries
   ✓ Log failures
   ✓ Keep logs for 90 days minimum

=============================================================================
  END OF CODE EXAMPLES
=============================================================================
*/
