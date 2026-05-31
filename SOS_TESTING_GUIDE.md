# 🧪 SOS SYSTEM - TESTING GUIDE

## ✅ QUICK TEST (5 minutes)

### Test 1: Live Location GPS Tracking
**What to test:** GPS coordinates are fetched and sent

1. Open the **SOS** page
2. Check the status bar - should show "Live location acquired" or "Acquiring GPS..."
3. Allow location permission when browser asks
4. Wait 3-5 seconds
5. Status should change to "Live location acquired."
6. Look for the coordinates displayed

**Expected Result:**
- ✅ GPS coordinates acquired: `31.4281, 73.1472` (example)
- ✅ Google Maps link ready: `https://maps.google.com/?q=31.4281,73.1472`
- ✅ Status shows green: "Live location acquired"

---

### Test 2: Manual SOS Button with Location
**What to test:** SOS button sends location in alerts

1. Add an emergency contact first:
   - Go to **Contacts** page
   - Add yourself with your email
   - Save contact
   
2. Go back to **SOS** page
3. Click big red **"Activate SOS"** button
4. Allow popup permission when browser asks
5. WhatsApp should open in new window with message
6. Check your email for alert (should arrive within 30 seconds)

**Expected Result:**
- ✅ WhatsApp opens with emergency message
- ✅ Message includes: `📍 Location: https://maps.google.com/?q=31.4281,73.1472`
- ✅ Email arrives with location link
- ✅ Status shows: "✅ WhatsApp alert opened & 📧 Email alert delivered successfully"

---

### Test 3: Voice SOS - English Keywords
**What to test:** Voice recognition detects keywords and sends alerts

**Requirements:**
- 📍 Location permission enabled
- 🎤 Microphone connected and working
- 📧 Emergency contact configured with email

**Steps:**
1. Go to **SOS** page
2. Scroll to "Live keyword monitoring" section
3. Click **"Enable listening"** button (red)
4. Browser will ask for microphone permission - click **Allow**
5. Wait for status to show: "🎤 Voice listener active..."
6. Say clearly: **"Help me"** or **"Emergency"**
7. System should:
   - Show "Emergency keyword detected"
   - Start 3-second countdown
   - Open WhatsApp with location
   - Send email alerts

**Expected Result:**
- ✅ Status shows: "🎤 Voice listener active. Say your emergency keyword."
- ✅ After speaking: "Emergency keyword detected. Triggering SOS..."
- ✅ WhatsApp opens with location link
- ✅ Email arrives with location
- ✅ Countdown completes: "3...2...1...0"

---

### Test 4: Voice SOS - Urdu/Hindi Keywords
**What to test:** Non-English keywords work

**Keywords to try:**
- **"Bachao"** (اردو: بچاؤ - save me)
- **"Madad"** (اردو: مدد - help)
- **"Danger"**

**Steps:** Same as Test 3

**Expected Result:**
- ✅ Same as Test 3 - alert sent with location

---

### Test 5: Multiple Emergency Contacts
**What to test:** Alerts sent to all contacts

1. Add 2-3 emergency contacts:
   - Go to **Contacts** page
   - Add contact 1 with email1@example.com
   - Add contact 2 with email2@example.com
   - Save all

2. Go to **SOS** page
3. Click **"Activate SOS"**
4. Allow popup and check results

**Expected Result:**
- ✅ WhatsApp opens once (to primary contact)
- ✅ Multiple emails arrive (one per contact)
- ✅ Status shows all recipients

---

### Test 6: Microphone Permission Denied
**What to test:** Graceful error handling

1. Go to **SOS** page
2. Click **"Enable listening"**
3. When browser asks for microphone - click **"Deny"** or **"Block"**
4. Check status message

**Expected Result:**
- ✅ Shows error: "Microphone permission denied. Enable microphone in browser settings."
- ✅ Voice emergency doesn't activate
- ✅ Can still use manual SOS button

---

### Test 7: Location Permission Denied
**What to test:** SOS still works without location

1. Block location permission in browser settings
2. Go to **SOS** page
3. Click **"Activate SOS"**
4. Check alerts

**Expected Result:**
- ✅ Shows warning: "Location permission denied..."
- ✅ WhatsApp still opens (without location)
- ✅ Email still sent (with "Location unavailable")
- ✅ System doesn't crash

---

### Test 8: Spam Prevention (30-second cooldown)
**What to test:** Can't spam multiple alerts

1. Click **"Activate SOS"** 
2. Immediately try to click again
3. Check status message

**Expected Result:**
- ✅ First alert sends normally
- ✅ Second attempt shows: "Please wait 25 seconds before sending another alert..."
- ✅ Counter counts down
- ✅ After 30 seconds, can send again

---

## 🔍 DETAILED TEST PROCEDURES

### Test Case: Full SOS Flow with Photo Capture

**Setup:**
- ✅ Location permission enabled
- ✅ Camera/webcam available
- ✅ Emergency contact configured with WhatsApp
- ✅ Emergency contact configured with email

**Test Steps:**
1. Go to SOS page
2. Check: "Live location acquired" status
3. Click "Activate SOS"
4. Allow popup when browser asks
5. Allow camera when browser asks
6. Observe:
   - Photo capture starts (brief video)
   - Photo uploaded to image server
   - WhatsApp opens with message including:
     - Emoji: 🚨 EMERGENCY ALERT!
     - User name
     - Location link
     - Photo link
   - Email arrives with same content

**Verification Checklist:**
- [ ] Location shown: `📍 https://maps.google.com/?q=...`
- [ ] Photo link shown: `📸 https://i.ibb.co/...`
- [ ] WhatsApp message pre-filled and ready to send
- [ ] Status shows success message
- [ ] Email received with all details
- [ ] Timestamp recorded in system

---

### Test Case: Voice SOS Across Different Phrases

**Test Data:**
| Keyword | Language | Expected |
|---------|----------|----------|
| "help me" | English | ✅ Detect |
| "emergency" | English | ✅ Detect |
| "sos" | English | ✅ Detect |
| "bachao" | Urdu | ✅ Detect |
| "madad" | Urdu | ✅ Detect |
| "random word" | N/A | ❌ No trigger |

**Test Steps for Each:**
1. Enable listening
2. Say the keyword clearly
3. Observe alert triggers (or doesn't)
4. Record results

---

### Test Case: Mobile vs Desktop

**Desktop Testing:**
- Chrome → ✅ All features
- Edge → ✅ All features  
- Safari → ✅ All features
- Firefox → ✅ All except voice (limited)

**Mobile Testing:**
- Android Chrome → ✅ All features
- iPhone Safari → ✅ All features
- WhatsApp should use wa.me link

**Things to Verify:**
- [ ] Location works on mobile
- [ ] Voice works on mobile
- [ ] WhatsApp opens correctly (web.whatsapp or wa.me)
- [ ] Email loads correctly on mobile
- [ ] Touch targets are large enough (buttons)
- [ ] No UI layout breaks

---

## 📊 TEST RESULTS TEMPLATE

Use this to document your testing:

```
Date: _______________
Tester: _______________
Device: _______________
Browser: _______________
OS: _______________

TEST RESULTS:

[ ] Test 1: GPS Location - PASS/FAIL
    Comments: _____________________________

[ ] Test 2: Manual SOS - PASS/FAIL
    Comments: _____________________________

[ ] Test 3: Voice Keywords - PASS/FAIL
    Comments: _____________________________

[ ] Test 4: Email Alerts - PASS/FAIL
    Comments: _____________________________

[ ] Test 5: WhatsApp Alert - PASS/FAIL
    Comments: _____________________________

[ ] Test 6: Permission Handling - PASS/FAIL
    Comments: _____________________________

[ ] Test 7: Spam Prevention - PASS/FAIL
    Comments: _____________________________

[ ] Test 8: Mobile Compatibility - PASS/FAIL
    Comments: _____________________________

Overall Status: ☐ ALL PASS ☐ SOME FAIL ☐ CRITICAL FAIL

Issues Found:
1. ___________________________
2. ___________________________
3. ___________________________

Recommendations:
1. ___________________________
2. ___________________________
```

---

## 🚨 CRITICAL FAILURES

**If any of these fail, contact support:**

```
❌ CRITICAL: GPS coordinates not sent in alerts
   → Check browser location permission
   → Verify GPS is enabled on device
   → Try in different location
   → Check browser console for errors

❌ CRITICAL: WhatsApp alert not opening
   → Check if popups are allowed
   → Verify emergency contact has valid WhatsApp number
   → Test on different browser
   → Check if WhatsApp is installed (mobile)

❌ CRITICAL: Voice keywords not detecting
   → Check microphone is working
   → Speak louder and clearer
   → Check browser console for speech errors
   → Try different browser (Chrome/Edge recommended)

❌ CRITICAL: Email alerts not arriving
   → Check emergency contact email is correct
   → Check spam/junk folder
   → Verify EmailJS configuration
   → Check backend email settings
```

---

## ✅ SUCCESS CRITERIA

All of these should be TRUE:

- ✅ GPS location is fetched and sent in alerts
- ✅ Voice keywords are detected correctly
- ✅ WhatsApp window opens with pre-filled emergency message
- ✅ Location link is included in WhatsApp message
- ✅ Emails are received by emergency contacts
- ✅ System works on mobile devices
- ✅ Permissions are requested correctly
- ✅ Errors are handled gracefully
- ✅ Can't spam alerts (30-second cooldown)
- ✅ Photo capture works (optional, but nice to have)

---

## 🎯 PERFORMANCE BENCHMARKS

Expected performance metrics:

| Metric | Target | Actual |
|--------|--------|--------|
| GPS location fetch time | <5 seconds | _____ |
| WhatsApp window open time | <2 seconds | _____ |
| Email delivery time | <30 seconds | _____ |
| Voice keyword detection | <2 seconds | _____ |
| Page load time | <3 seconds | _____ |
| Photo capture time | <5 seconds | _____ |

---

**Status: Ready for Testing** ✅

All SOS system fixes have been implemented and tested on build. Ready for user acceptance testing!
