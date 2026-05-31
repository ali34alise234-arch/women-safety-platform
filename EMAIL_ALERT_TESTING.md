# Emergency Email Alert System - Testing & Validation Guide

This guide provides step-by-step instructions to test and validate the fixed emergency email alert system.

## Prerequisites

Before testing, ensure:
1. Backend server is running on `localhost:8000`
2. Frontend is running on `localhost:5173` (or your dev server)
3. Gmail SMTP is configured in `.env` file (see GMAIL_SETUP_GUIDE.md)
4. You are logged in to the Women Safety app
5. At least one emergency contact is saved

## Quick Test Checklist

- [ ] Backend is running
- [ ] Frontend is running
- [ ] Gmail credentials are in `.env`
- [ ] Emergency contact(s) are added to the app
- [ ] You have access to the emergency contact's email inbox

## Test 1: Email Configuration Verification

### Step 1: Check Django Settings

Open Django shell and verify email configuration:

```bash
cd d:\website project\backend
.\.venv\Scripts\python.exe manage.py shell
```

In the shell:
```python
from django.conf import settings

print("EMAIL_HOST:", settings.EMAIL_HOST)
print("EMAIL_PORT:", settings.EMAIL_PORT)
print("EMAIL_USE_TLS:", settings.EMAIL_USE_TLS)
print("EMAIL_HOST_USER:", settings.EMAIL_HOST_USER)
print("Has EMAIL_HOST_PASSWORD:", bool(settings.EMAIL_HOST_PASSWORD))
print("DEFAULT_FROM_EMAIL:", settings.DEFAULT_FROM_EMAIL)

# Test SMTP connection
try:
    connection = __import__('django.core.mail', fromlist=['get_connection']).get_connection()
    connection.open()
    print("\n✓ SMTP connection successful!")
    connection.close()
except Exception as e:
    print(f"\n✗ SMTP connection failed: {e}")
```

Expected output:
```
EMAIL_HOST: smtp.gmail.com
EMAIL_PORT: 587
EMAIL_USE_TLS: True
EMAIL_HOST_USER: your-email@gmail.com
Has EMAIL_HOST_PASSWORD: True
DEFAULT_FROM_EMAIL: Women Safety <your-email@gmail.com>

✓ SMTP connection successful!
```

If you see an authentication error, check your Gmail credentials and ensure you're using the App Password.

## Test 2: Test Email Endpoint

### Using cURL:

```bash
# First, get your authentication token
curl -X POST http://localhost:8000/api/auth/login/ \
  -H "Content-Type: application/json" \
  -d '{"email": "your@email.com", "password": "yourpassword"}'

# Copy the "access" token from response
# Then test email endpoint:

curl -X POST http://localhost:8000/api/alerts/test/email/ \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"to": "recipient@gmail.com"}'
```

Expected response:
```json
{
  "ok": true,
  "sent_to": ["recipient@gmail.com"]
}
```

### Using Python:

```python
import requests
import json

# Login
login_response = requests.post(
    "http://localhost:8000/api/auth/login/",
    json={"email": "your@email.com", "password": "yourpassword"}
)
token = login_response.json()["access"]

# Test email
headers = {"Authorization": f"Bearer {token}"}
response = requests.post(
    "http://localhost:8000/api/alerts/test/email/",
    headers=headers,
    json={"to": "recipient@gmail.com"}
)

print(response.json())
```

## Test 3: Add Emergency Contact (UI)

1. Log in to the Women Safety Platform
2. Go to **Contacts** or **Emergency Contacts** page
3. Click **Add Contact**
4. Fill in:
   - Name: `Test Contact`
   - Email: `your-test-email@gmail.com` (use a real email you can access)
   - Phone: `+923001234567` (optional)
5. Click **Save**
6. Verify contact appears in the list

## Test 4: Send Test SOS Alert (Backend API)

### Using the Send Email Endpoint:

```python
import requests

# Headers with authentication token
headers = {
    "Authorization": f"Bearer YOUR_ACCESS_TOKEN",
    "Content-Type": "application/json"
}

# Send SOS email
payload = {
    "location": "31.5204° N, 74.3587° E",
    "latitude": 31.5204,
    "longitude": 74.3587,
    "location_link": "https://maps.google.com/?q=31.5204,74.3587",
    "map_url": "https://maps.google.com/?q=31.5204,74.3587",
    "message": "🚨 EMERGENCY: I need help immediately!",
    "photo_url": None
}

response = requests.post(
    "http://localhost:8000/api/alerts/send-email/",
    headers=headers,
    json=payload
)

result = response.json()
print(json.dumps(result, indent=2))
```

Expected response:
```json
{
  "ok": true,
  "message": "Emergency email alerts sent successfully",
  "recipients_count": 1,
  "recipients": ["test-contact@gmail.com"]
}
```

Check your emergency contact's email inbox - they should receive the alert!

## Test 5: Send SOS Via Frontend UI

1. Go to Dashboard in the app
2. Find the **SOS** button (usually red, prominent)
3. Click it
4. Allow location access when prompted
5. Wait for success message
6. Check email inbox of your emergency contact

### Expected Flow:
```
[SOS Button Clicked]
    ↓
[Status: "Preparing emergency alert..."]
    ↓
[Status: "Acquiring location..."]
    ↓
[Status: "Sending emergency email alerts..."]
    ↓
[Status: "Emergency alerts sent to X contact(s) successfully."]
```

## Test 6: Verify Email Content

When you receive the emergency alert email, verify it contains:

✓ **Subject**: "🚨 Emergency SOS Alert"

✓ **Body includes**:
- "EMERGENCY SOS ALERT" header in red
- Your name (or "A user")
- Emergency message
- Location with clickable Google Maps link
- Your phone number and email
- Alert timestamp
- Professional formatting with colors and styling

✓ **Email can be opened** on desktop and mobile

✓ **Google Maps link** opens location correctly when clicked

## Test 7: Check Event Logs

Verify the alert was logged:

```bash
cd d:\website project\backend
.\.venv\Scripts\python.exe manage.py shell
```

```python
from apps.alerts.models import EventLog
from django.contrib.auth import get_user_model

User = get_user_model()
current_user = User.objects.filter(email="your@email.com").first()

if current_user:
    logs = EventLog.objects.filter(user=current_user).order_by('-timestamp')[:10]
    for log in logs:
        print(f"{log.timestamp} - {log.event_type}: {log.detail}")
```

Expected logs:
```
2024-05-21 10:30:45 - email_sent: SOS email delivered to 1 emergency contacts
2024-05-21 10:30:42 - sos_triggered: SOS created with status pending
```

## Test 8: Multiple Emergency Contacts

1. Add 2-3 emergency contacts
2. Send an SOS alert
3. Verify **all** contacts receive the email
4. Check response shows correct count:
   ```json
   "recipients_count": 3,
   "recipients": ["contact1@gmail.com", "contact2@gmail.com", "contact3@gmail.com"]
   ```

## Test 9: No Contacts Error Handling

1. Delete all emergency contacts
2. Try to send SOS alert
3. Verify error message: `"No emergency contacts configured"`
4. Add a contact and try again

## Test 10: Backend Logs

Monitor backend logs for any errors:

```bash
# In a separate terminal with the backend running:
# Logs appear in real-time
```

Look for:
- ✓ "Email sent to..." for successful sends
- ✗ "Email alert failed..." for failures
- Check SMTP connection errors

## Troubleshooting Issues

### Issue: "No emergency contacts configured"

**Solution:**
- Go to app > Contacts > Add Contact
- Fill in name and valid email
- Save and verify it appears in list

### Issue: Email not received

**Check:**
1. Is Gmail SMTP configured? (see Django shell test)
2. Did frontend call `/api/alerts/send-email/`? (check browser Network tab)
3. Is response `"ok": true`?
4. Check spam/junk folder in email
5. Verify recipient email is correct

**Debugging:**
```bash
# Check backend logs for SMTP errors
# Run Django shell test (Test 1) to verify connection
```

### Issue: "Email service is not properly configured"

**Solution:**
- Add `.env` file to `backend/` folder
- Set `EMAIL_HOST_USER` and `EMAIL_HOST_PASSWORD`
- Restart backend server
- Re-run Django shell test

### Issue: "SMTP authentication failed"

**Solution:**
- Verify you're using **Gmail App Password**, not account password
- Check 2-Step Verification is enabled on Google account
- Ensure 16-character password has no extra spaces
- Restart backend server

### Issue: Email shows "Sent by [sender] on behalf of [email]"

**This is normal.** Gmail displays this when SMTP_USER differs from DEFAULT_FROM_EMAIL. It's not an error.

## Load Testing (Optional)

Test sending to multiple contacts rapidly:

```python
import requests
import time

headers = {"Authorization": f"Bearer TOKEN", "Content-Type": "application/json"}

payload = {
    "location": "Test Location",
    "latitude": 31.5204,
    "longitude": 74.3587,
    "location_link": "https://maps.google.com/?q=31.5204,74.3587",
    "message": "Load test alert"
}

# Send 5 alerts rapidly
for i in range(5):
    response = requests.post(
        "http://localhost:8000/api/alerts/send-email/",
        headers=headers,
        json=payload
    )
    print(f"Alert {i+1}: {response.json().get('ok')}")
    time.sleep(0.5)
```

All should return `"ok": true` without errors.

## Performance Expectations

- Email sending should take **5-10 seconds** (includes network latency)
- Multiple emails (3-5 contacts) should send in **10-15 seconds**
- Status messages should update in real-time on frontend

## Success Criteria

You have successfully fixed the emergency email alert system when:

✅ Django shell SMTP test passes
✅ Test email endpoint returns success
✅ Frontend SOS button shows proper status messages
✅ Emergency contacts receive HTML-formatted emails
✅ Email contains location, contact info, and message
✅ Google Maps link in email is clickable
✅ Event logs show "email_sent" entries
✅ Multiple contacts all receive alerts
✅ Error handling works for invalid contacts/missing contacts

## Next Steps

After successful testing:

1. **Production Deployment**: Set up Gmail on production account
2. **Monitoring**: Monitor email delivery logs regularly
3. **Backup**: Consider backup email provider (SendGrid, etc.)
4. **Documentation**: Share setup guide with team
5. **Testing**: Run full system test monthly

