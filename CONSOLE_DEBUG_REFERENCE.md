======================================================================
WOMEN SAFETY PLATFORM - CONSOLE DEBUGGING REFERENCE CARD
======================================================================

QUICK START:
Copy and paste these commands into browser console (F12 → Console)

======================================================================
1. BASIC HEALTH CHECK
======================================================================

// Check if EmailJS is properly configured
debugEmailJS.healthCheck()

Expected output:
✅ EmailJS configuration: OK

======================================================================
2. CONFIGURATION STATUS
======================================================================

// See your EmailJS credentials
debugEmailJS.checkConfig()

Expected output:
Table showing:
- serviceId: ✅ Configured
- templateId: ✅ Configured  
- userId: ✅ Configured

======================================================================
3. VALIDATE ENVIRONMENT
======================================================================

// Check if all required environment variables are set
debugEmailJS.validateEnv()

Expected output:
✅ EmailJS configuration is valid

======================================================================
4. CHECK CONTACTS
======================================================================

// Validate your emergency contacts
debugEmailJS.checkContacts(userContacts)

Expected output:
Total contacts: 5
Valid email contacts: 4/5
[Table showing name and email of valid contacts]

If you get an error, your contacts might not have email addresses.

======================================================================
5. SEND TEST EMAIL
======================================================================

// Send a test email to verify configuration
await debugEmailJS.sendTestEmail('test@gmail.com', currentUser)

Replace 'test@gmail.com' with YOUR email address

Expected output:
✅ Test email sent successfully!
📧 Recipient: test@gmail.com
⏱️ Check your inbox (may take 1-2 minutes)

======================================================================
6. SIMULATE SOS ALERT
======================================================================

// Simulate full SOS alert to all contacts
await debugEmailJS.simulateSOSAlert(userContacts, currentUser, {
  formatted: "123 Main St, City",
  latitude: "40.7128",
  longitude: "-74.0060"
})

Expected output:
Sending to contacts... [array of contacts]
Alert Result:
✅ Successful: 3/3
❌ Failed: 0/3
[Table showing each email status]

======================================================================
7. FULL DIAGNOSTIC (RECOMMENDED)
======================================================================

// Run complete diagnostic test
await debugEmailJS.fullDiagnostic(userContacts, currentUser)

This will:
✓ Check configuration
✓ Validate contacts
✓ Send test email
✓ Show full report

Expected output:
[STEP 1] Checking Configuration
✅ EmailJS configuration is valid

[STEP 2] Validating Contacts
Valid contacts: X/X

[STEP 3] Send Test Email
✅ Test email sent successfully!

DIAGNOSTIC COMPLETE
✅ If all tests passed, your email system is ready!

======================================================================
8. GET HELP
======================================================================

// Show all available commands
debugEmailJS.help()

======================================================================
COMMON SCENARIOS:
======================================================================

SCENARIO 1: Configure for first time
→ debugEmailJS.healthCheck()
→ Check output for missing credentials

SCENARIO 2: Test email delivery
→ debugEmailJS.sendTestEmail('your-email@gmail.com', currentUser)
→ Wait 1-2 minutes and check inbox

SCENARIO 3: Debug SOS not sending
→ debugEmailJS.fullDiagnostic(userContacts, currentUser)
→ Check console output for errors
→ Look for [EmailJS-ERROR] messages

SCENARIO 4: Check why contact email not sent
→ debugEmailJS.checkContacts(userContacts)
→ See which contacts have invalid emails

SCENARIO 5: Verify template is correct
→ debugEmailJS.checkConfig()
→ Compare with EmailJS dashboard

======================================================================
READING CONSOLE LOGS:
======================================================================

Log Format: [timestamp] [EmailJS-LEVEL] message

LEVELS:
- [EmailJS-DEBUG]   : Detailed diagnostic info
- [EmailJS-INFO]    : Important events
- [EmailJS-WARN]    : Warnings (non-critical)
- [EmailJS-ERROR]   : Errors (critical)

Example log sequence:
[11:30:45] [EmailJS-INFO] 🚨 Starting emergency alert process...
[11:30:45] [EmailJS-DEBUG] Validating EmailJS configuration...
[11:30:45] [EmailJS-DEBUG] ✅ EmailJS configuration valid
[11:30:45] [EmailJS-DEBUG] Validating emergency contacts...
[11:30:45] [EmailJS-DEBUG] Valid contacts: 2/2
[11:30:45] [EmailJS-INFO] Sending emails to 2 contact(s)...
[11:30:45] [EmailJS-DEBUG] [1/2] Sending to friend@gmail.com...
[11:30:46] [EmailJS-DEBUG] ✅ Email sent to friend@gmail.com
[11:30:46] [EmailJS-DEBUG] [2/2] Sending to family@gmail.com...
[11:30:47] [EmailJS-DEBUG] ✅ Email sent to family@gmail.com
[11:30:47] [EmailJS-INFO] ✅ Successfully sent 2/2 emergency alerts

======================================================================
ERROR MESSAGES & FIXES:
======================================================================

ERROR 1: "VITE_EMAILJS_SERVICE_ID not configured"
FIX: Add to frontend/.env and restart server

ERROR 2: "No emergency contacts with valid email addresses"
FIX: Add emergency contact with email to your profile

ERROR 3: "Invalid email format"
FIX: Check contact email spelling (must have @ and .)

ERROR 4: "401 Unauthorized from EmailJS"
FIX: Check VITE_EMAILJS_USER_ID is correct

ERROR 5: "Test email failed"
FIX: Verify test email address is correct (has @)

======================================================================
ACCESSING IN DEVELOPMENT:
======================================================================

OPTION 1: Import in component
import { debugEmailJS } from './services/debugEmailJS';
// Then use: debugEmailJS.healthCheck()

OPTION 2: Console only (recommended for testing)
// Open browser console (F12)
// Paste commands directly

OPTION 3: Add to window global
// In main.jsx add:
import { debugEmailJS } from './services/debugEmailJS';
window.debugEmailJS = debugEmailJS;

// Then in console:
debugEmailJS.healthCheck()

======================================================================
BEST PRACTICES:
======================================================================

1. Always run healthCheck() first
   → Confirms configuration is valid

2. Run fullDiagnostic() before reporting issues
   → Most common issues are caught automatically

3. Check browser console [EmailJS-*] logs
   → Provides detailed debugging information

4. Test with one contact first
   → Easier to debug if something fails

5. Test with multiple contacts
   → Verifies parallel sending works

6. Check spam folder
   → Emails sometimes go to spam initially

7. Wait 1-2 minutes for delivery
   → Email is not instant

8. Save console output before reporting
   → Right-click → Save as for bug reports

======================================================================
PRODUCTION MONITORING:
======================================================================

In production, monitor these console messages:

✅ GOOD SIGNS:
- "✅ Successfully sent X/X emergency alerts"
- No [EmailJS-ERROR] messages
- All contacts receive emails

⚠️  WARNING SIGNS:
- [EmailJS-WARN] messages appear
- Some emails fail but others succeed
- Delivery takes >5 minutes

❌ CRITICAL:
- [EmailJS-ERROR] messages
- 0/X alerts sent
- Authentication failures

======================================================================
GETTING SUPPORT:
======================================================================

Before asking for help, provide:

1. Output of: debugEmailJS.healthCheck()
2. Output of: debugEmailJS.fullDiagnostic(...)
3. Console logs showing [EmailJS-*] messages
4. EmailJS dashboard template configuration
5. frontend/.env file (REMOVE credentials first!)

======================================================================
