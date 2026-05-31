# Quick Reference - Emergency Email Alert System

## 🚀 Quick Setup (5 minutes)

```bash
# 1. Enable Gmail 2-Step Verification
#    → https://myaccount.google.com/security

# 2. Generate Gmail App Password
#    → https://myaccount.google.com/apppasswords
#    → Select: Mail + Windows Computer
#    → Copy 16-character password

# 3. Create .env file in backend/
cd d:\website project\backend
cat > .env << 'EOF'
DJANGO_SECRET_KEY=your-secret-key
DJANGO_DEBUG=True
DJANGO_ALLOWED_HOSTS=localhost,127.0.0.1
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USE_TLS=True
EMAIL_HOST_USER=your-email@gmail.com
EMAIL_HOST_PASSWORD=xxxx xxxx xxxx xxxx
DEFAULT_FROM_EMAIL="Women Safety <your-email@gmail.com>"
EOF

# 4. Restart backend
# (Stop Ctrl+C and restart or use task runner)

# 5. Done! ✅
```

## 📧 API Endpoints

```bash
# Send SOS Email
POST /api/alerts/send-email/
Body: {
  "location": "31.5204° N, 74.3587° E",
  "latitude": 31.5204,
  "longitude": 74.3587,
  "location_link": "https://maps.google.com/?q=31.5204,74.3587",
  "message": "Emergency SOS Alert"
}

# Test Email
POST /api/alerts/test/email/
Body: { "to": "recipient@gmail.com" }

# View Event Logs
GET /api/alerts/test/logs/
```

## ✅ Testing Checklist

- [ ] `.env` file created with Gmail credentials
- [ ] Backend restarted
- [ ] Test email endpoint returns success
- [ ] Emergency contact added in app
- [ ] SOS button shows status messages
- [ ] Email received by contact(s)
- [ ] Email contains location link
- [ ] Event logs show "email_sent"

## 🐛 Troubleshooting

| Problem | Solution |
|---------|----------|
| "Email delivery blocked" | Add `.env` file with EMAIL_HOST_USER and PASSWORD |
| "SMTP authentication failed" | Using App Password? Not regular password? |
| "No emergency contacts" | Add contact in app's Contacts page |
| "Email not received" | Check spam folder, verify email address |
| "SMTP connection timeout" | Check internet, verify firewall not blocking port 587 |

## 📱 Frontend Integration

```javascript
// Already integrated! Just use:
import { alertApi } from '../services/api';

const response = await alertApi.sendSOSEmail({
  location: "31.5204° N, 74.3587° E",
  latitude: 31.5204,
  longitude: 74.3587,
  location_link: "https://maps.google.com/?q=31.5204,74.3587",
  message: "🚨 EMERGENCY"
});

if (response.data?.ok) {
  console.log("✓ Emails sent!");
} else {
  console.log("✗ Error:", response.data?.error);
}
```

## 🔍 Verify Configuration

```bash
cd d:\website project\backend
.\.venv\Scripts\python.exe manage.py shell

# In shell:
from django.conf import settings
from django.core.mail import get_connection

# Check settings
print("EMAIL_HOST_USER:", settings.EMAIL_HOST_USER)
print("EMAIL_HOST:", settings.EMAIL_HOST)

# Test connection
try:
    conn = get_connection()
    conn.open()
    print("✓ SMTP connection successful!")
    conn.close()
except Exception as e:
    print("✗ SMTP failed:", e)
```

## 📊 Database Logs

```bash
# In Django shell:
from apps.alerts.models import EventLog
from django.contrib.auth import get_user_model

User = get_user_model()
user = User.objects.first()
logs = EventLog.objects.filter(user=user).order_by('-timestamp')[:10]

for log in logs:
    print(f"{log.timestamp} - {log.event_type}: {log.detail}")
```

## 📚 Full Documentation

- **Setup Guide**: [GMAIL_SETUP_GUIDE.md](GMAIL_SETUP_GUIDE.md)
- **Testing Guide**: [EMAIL_ALERT_TESTING.md](EMAIL_ALERT_TESTING.md)  
- **Implementation Docs**: [EMAIL_ALERT_IMPLEMENTATION.md](EMAIL_ALERT_IMPLEMENTATION.md)

## 🎯 Key Files Modified

```
Backend:
  apps/alerts/views.py         ← New SendSOSEmailView endpoint
  apps/alerts/services.py      ← New send_email_alert_html() method
  apps/alerts/serializers.py   ← New SendSOSEmailSerializer
  apps/alerts/urls.py          ← New send-email/ route

Frontend:
  src/hooks/useEmergencyAlert.js   ← Call backend API
  src/services/api.js              ← sendSOSEmail() method
```

## 🔐 Security Checklist

- [ ] Never commit `.env` to Git
- [ ] Use Gmail App Password, not account password
- [ ] 2-Step Verification enabled on Google account
- [ ] CORS configured properly
- [ ] Authentication required for email endpoint
- [ ] All email attempts logged

## 🚨 SOS Flow

```
User Clicks SOS
  ↓
getLocation() → Gets GPS coordinates
  ↓
alertApi.sendSOSEmail() → POST to backend
  ↓
Backend: Fetch emergency contacts from DB
  ↓
Backend: Create HTML email with location
  ↓
Backend: Send via Gmail SMTP
  ↓
Backend: Log event to database
  ↓
Response: {"ok": true, "recipients_count": 2}
  ↓
Frontend: Show success message
  ↓
Emergency contacts receive email
```

## ⏱️ Performance

- Get location: 2-5 sec
- Send email: 5-10 sec per contact
- Total SOS flow: 10-20 sec
- Multiple contacts: Add 2-3 sec per contact

## 🆘 Emergency Contact

If emails still not working:
1. Read GMAIL_SETUP_GUIDE.md completely
2. Verify `.env` file exists and has correct values
3. Test with `/api/alerts/test/email/` endpoint
4. Check Django shell SMTP connection test
5. Review backend console logs for errors

---

**Remember**: Use Gmail **App Password** (16-char code), not your regular Gmail password!

