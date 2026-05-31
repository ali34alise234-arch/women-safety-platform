# Gmail SMTP Setup for Emergency Email Alerts

This guide explains how to set up Gmail as the email provider for the Women Safety Platform's emergency SOS alert system.

## Step 1: Enable 2-Factor Authentication on Your Google Account

1. Go to [myaccount.google.com](https://myaccount.google.com)
2. Click **Security** in the left menu
3. Scroll to **How you sign in to Google**
4. Enable **2-Step Verification** if not already enabled
   - Choose your verification method (phone recommended)
   - Complete the verification process

## Step 2: Generate Gmail App Password

Once 2-Step Verification is enabled:

1. Go back to Google Account Security page
2. Scroll to **Your passwords**
3. Click **App passwords** (this only appears if 2-Step Verification is enabled)
4. Select:
   - **App**: Mail
   - **Device**: Windows Computer (or your device)
5. Click **Generate**
6. Google will show a **16-character password**
7. **Copy this password** - you'll need it next

## Step 3: Configure Environment Variables

In the project root, create or update your `.env` file with:

```env
# Email Configuration for SOS Alerts
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USE_TLS=True
EMAIL_HOST_USER=your-email@gmail.com
EMAIL_HOST_PASSWORD=xxxx xxxx xxxx xxxx
DEFAULT_FROM_EMAIL="Women Safety <your-email@gmail.com>"
```

**Important Notes:**
- Replace `your-email@gmail.com` with your actual Gmail address
- The `EMAIL_HOST_PASSWORD` should be the 16-character app password (with spaces as shown)
- **DO NOT use your regular Gmail password** - use the App Password only

## Step 4: Update .env File Location

The `.env` file should be placed in: `d:\website project\backend\.env`

Example:
```env
DJANGO_SECRET_KEY=your-secret-key-here
DJANGO_DEBUG=True
DJANGO_ALLOWED_HOSTS=localhost,127.0.0.1
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USE_TLS=True
EMAIL_HOST_USER=your-email@gmail.com
EMAIL_HOST_PASSWORD=xxxx xxxx xxxx xxxx
DEFAULT_FROM_EMAIL="Women Safety <your-email@gmail.com>"
```

## Step 5: Restart Backend Server

After updating `.env`:

1. Stop the backend server (if running)
2. Restart it with: `python manage.py runserver`
3. The new environment variables will be loaded

## Testing Email Configuration

### Method 1: Using the Test Email Endpoint

Send a POST request to: `POST /api/alerts/test/email/`

**Example using cURL:**
```bash
curl -X POST http://localhost:8000/api/alerts/test/email/ \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"to": "recipient@example.com", "subject": "Test Email"}'
```

**Example using Python:**
```python
import requests

headers = {
    "Authorization": "Bearer YOUR_ACCESS_TOKEN",
    "Content-Type": "application/json"
}

data = {
    "to": "recipient@example.com",
    "subject": "Test Emergency Email"
}

response = requests.post(
    "http://localhost:8000/api/alerts/test/email/",
    json=data,
    headers=headers
)
print(response.json())
```

### Method 2: Via Django Shell

```bash
cd d:\website project\backend
.\.venv\Scripts\python.exe manage.py shell
```

Then in the shell:
```python
from common.utils import send_system_email

try:
    send_system_email(
        subject="Test Emergency Email",
        message="This is a test email from the Women Safety Platform.",
        recipients=["test-recipient@gmail.com"]
    )
    print("✓ Email sent successfully!")
except Exception as e:
    print(f"✗ Email failed: {e}")
```

## Understanding the Email Flow

When a user clicks SOS or triggers voice alert:

```
User Activates SOS
    ↓
Frontend gets location
    ↓
Frontend calls /api/alerts/send-email/ endpoint
    ↓
Backend fetches emergency contacts from database
    ↓
Backend creates HTML-formatted email
    ↓
Backend connects to Gmail SMTP server
    ↓
Backend sends email to all emergency contacts
    ↓
Frontend shows success/failure message
```

## Email Content

The emergency email includes:
- **User Name**: From the user's account
- **Live Location**: Google Maps link to current GPS location
- **Phone Number**: User's emergency contact phone
- **Alert Message**: Custom message or default "Emergency SOS Alert"
- **Timestamp**: When the alert was triggered
- **Formatted HTML**: Professional, easy-to-read layout

## Troubleshooting

### Issue: "Email delivery blocked: missing EMAIL_HOST_USER or EMAIL_HOST_PASSWORD"

**Solution:**
- Check that `.env` file exists in `backend/` folder
- Verify `EMAIL_HOST_USER` and `EMAIL_HOST_PASSWORD` are set
- Restart the backend server

### Issue: "SMTP authentication failed"

**Solution:**
- Verify you're using the 16-character **App Password**, not your regular Gmail password
- Check that 2-Step Verification is enabled
- Make sure you copied the password correctly (no extra spaces)

### Issue: "SMTP recipients refused"

**Solution:**
- Verify emergency contact emails are valid
- Check that contact email addresses are saved correctly in the app
- Test with your own email first

### Issue: "Connection timeout"

**Solution:**
- Check internet connection
- Verify Gmail SMTP settings are correct:
  - HOST: `smtp.gmail.com`
  - PORT: `587`
  - USE_TLS: `True`

### Issue: "Less secure app access"

**Solution:**
- Google has deprecated "Less Secure Apps"
- Always use **App Passwords** instead
- Ensure 2-Step Verification is enabled

## Security Best Practices

1. **Never commit `.env` file to Git** - it contains sensitive credentials
2. **Use App Passwords, not regular Gmail password**
3. **Enable 2-Step Verification** on your Google account
4. **Keep credentials private** - only share with trusted deployment environments
5. **Monitor logs** for email delivery failures

## For Production Deployment

When deploying to production:

1. Create a **dedicated Gmail account** for the application (not a personal account)
2. Enable 2-Step Verification on the production account
3. Generate an App Password for production use
4. Set environment variables securely (via hosting platform, not in code)
5. Monitor email delivery logs for issues
6. Set up email provider monitoring/alerts

## Testing the Complete Flow

1. Add an emergency contact in the app
2. Click the SOS button
3. Allow location access when prompted
4. Wait for "success" message
5. Check the emergency contact's email inbox
6. Verify they received the alert with location and details

## Support

If emails still aren't sending:
1. Check backend logs: `python manage.py tail` or check console output
2. Verify `.env` file has correct values
3. Test with the `/api/alerts/test/email/` endpoint
4. Check email account hasn't been compromised
5. Ensure firewall/ISP isn't blocking port 587

