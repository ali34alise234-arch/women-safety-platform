/*
=============================================================================
  EMAILJS TEMPLATE SETUP GUIDE
=============================================================================

This document shows you how to set up the EmailJS template for emergency alerts.

=============================================================================
  STEP-BY-STEP SETUP
=============================================================================

1. SIGN UP / LOGIN TO EMAILJS
   ─────────────────────────
   Visit: https://www.emailjs.com/
   - Click "Sign Up" if new user
   - Click "Sign In" if existing user
   - Use Google, GitHub, or Email

2. ADD AN EMAIL SERVICE
   ──────────────────────
   - Click "Add New Service" in the Email Services section
   - Choose your email provider (Gmail, Outlook, Yahoo, etc.)
   - For Gmail:
     * Click "Gmail"
     * Click "Connect Account"
     * Authorize EmailJS to access Gmail
     * Click "Create Service"
   - Note the SERVICE_ID (e.g., service_abc123xyz)

3. CREATE EMAIL TEMPLATE
   ──────────────────────
   - Go to "Email Templates" section
   - Click "Create New Template"
   - Fill in the template details:

   TEMPLATE NAME: Emergency Alert Email
   
   FROM NAME: {{from_name | 'Women Safety System'}}
   FROM EMAIL: Use service default
   
   TO EMAIL: {{to_email}}
   TO NAME: {{to_name}}

4. COMPOSE EMAIL
   ──────────────
   
   SUBJECT:
   ┌─────────────────────────────────────┐
   │ 🚨 EMERGENCY ALERT - IMMEDIATE HELP │
   │    NEEDED FROM {{user_name}}        │
   └─────────────────────────────────────┘

   BODY (Use HTML Editor):
   ┌──────────────────────────────────────────────────────────────┐
   │ <!DOCTYPE html>                                               │
   │ <html>                                                        │
   │ <head>                                                        │
   │   <style>                                                     │
   │     body { font-family: Arial, sans-serif; }                │
   │     .container { max-width: 600px; margin: 0 auto; }        │
   │     .alert-header { background: #dc2626; color: white; }    │
   │     .section { margin: 20px 0; padding: 15px; }             │
   │     .location-box { background: #f3f4f6; padding: 15px; }   │
   │     .timestamp { font-size: 12px; color: #6b7280; }         │
   │   </style>                                                    │
   │ </head>                                                       │
   │ <body>                                                        │
   │   <div class="container">                                    │
   │     <div class="alert-header">                              │
   │       <h2>🚨 EMERGENCY ALERT 🚨</h2>                        │
   │     </div>                                                    │
   │                                                               │
   │     <div class="section">                                    │
   │       <p><strong>{{user_name}} needs IMMEDIATE help!</strong></p>
   │       <p>You have been notified as an emergency contact.</p> │
   │     </div>                                                    │
   │                                                               │
   │     <div class="location-box">                               │
   │       <h3>📍 LIVE LOCATION:</h3>                            │
   │       <p><strong>{{location}}</strong></p>                   │
   │       <p>Coordinates: {{latitude}}, {{longitude}}</p>        │
   │       <p>                                                     │
   │         <a href="{{map_url}}" style="background: #dc2626; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px; display: inline-block;">
   │           📺 OPEN LIVE MAP                                   │
   │         </a>                                                  │
   │       </p>                                                    │
   │     </div>                                                    │
   │                                                               │
   │     <div class="section">                                    │
   │       <h3>📞 CONTACT INFORMATION:</h3>                       │
   │       <p>Name: <strong>{{user_name}}</strong></p>           │
   │       <p>Email: <strong>{{user_email}}</strong></p>         │
   │       <p>Phone: <strong>{{user_phone}}</strong></p>         │
   │     </div>                                                    │
   │                                                               │
   │     <div class="section">                                    │
   │       <h3>⏰ ALERT TIME:</h3>                                │
   │       <p>{{time}}</p>                                         │
   │     </div>                                                    │
   │                                                               │
   │     <div class="section">                                    │
   │       <h3>📝 EMERGENCY MESSAGE:</h3>                         │
   │       <p>{{message}}</p>                                      │
   │     </div>                                                    │
   │                                                               │
   │     {{#if photo_url}}                                         │
   │     <div class="section">                                    │
   │       <h3>📸 LIVE PHOTO:</h3>                                │
   │       <img src="{{photo_url}}" alt="Emergency Photo" style="max-width: 100%; height: auto; border-radius: 5px;" />
   │     </div>                                                    │
   │     {{/if}}                                                   │
   │                                                               │
   │     <div class="section" style="background: #fef2f2; border-left: 4px solid #dc2626;">
   │       <strong>⚠️  IMMEDIATE ACTION REQUIRED</strong>         │
   │       <p>Contact {{user_name}} immediately.</p>             │
   │       <p>If unsure about the situation, please contact       │
   │       emergency services in your area.</p>                   │
   │     </div>                                                    │
   │                                                               │
   │     <div class="timestamp">                                  │
   │       <p>This email was sent by Women Safety Platform</p>   │
   │       <p>Alert ID: {{alert_id}}</p>                         │
   │     </div>                                                    │
   │   </div>                                                      │
   │ </body>                                                       │
   │ </html>                                                       │
   └──────────────────────────────────────────────────────────────┘

5. COPY ALL TEMPLATE VARIABLES
   ────────────────────────────
   From the text above, you're using these variables:
   
   ✓ {{user_name}}      - Person who triggered alert
   ✓ {{location}}       - Location description
   ✓ {{latitude}}       - GPS latitude
   ✓ {{longitude}}      - GPS longitude
   ✓ {{map_url}}        - Google Maps link
   ✓ {{user_email}}     - User's email
   ✓ {{user_phone}}     - User's phone
   ✓ {{time}}           - Alert timestamp
   ✓ {{message}}        - Emergency message
   ✓ {{photo_url}}      - Optional live photo
   ✓ {{to_email}}       - Recipient email (auto)
   ✓ {{to_name}}        - Recipient name (auto)

6. SAVE TEMPLATE
   ──────────────
   - Click "Save" button
   - Note the TEMPLATE_ID (e.g., template_abc123xyz)
   - It appears in the template list

7. GET YOUR IDs
   ────────────
   
   SERVICE_ID:
   - Go to "Email Services"
   - Click your service
   - Copy the Service ID
   - Format: service_xxxxxxxxx
   
   TEMPLATE_ID:
   - Go to "Email Templates"
   - Click your template
   - Copy the Template ID at the top
   - Format: template_xxxxxxxxx
   
   USER_ID (Public Key):
   - Click Account (top right)
   - Click "API Keys"
   - Copy the Public Key
   - Format: xxxxxxxxxxxxxxxxxxxxxxxx

8. UPDATE FRONTEND .ENV
   ─────────────────────
   
   File: frontend/.env
   
   Add or update:
   ┌────────────────────────────────────────────────────┐
   │ VITE_API_URL=http://localhost:8000/api/            │
   │ VITE_EMAILJS_SERVICE_ID=service_abc123xyz          │
   │ VITE_EMAILJS_TEMPLATE_ID=template_abc123xyz        │
   │ VITE_EMAILJS_USER_ID=xxxxxxxxxxxxxxxxxxxxxxxx      │
   │ VITE_IMGBB_API_KEY=your_imgbb_key                 │
   │ VITE_GOOGLE_MAPS_API_KEY=your_maps_key            │
   └────────────────────────────────────────────────────┘

9. RESTART FRONTEND
   ────────────────
   In terminal:
   $ npm run dev
   
   The frontend will reload with new environment variables

10. TEST EMAIL SENDING
    ──────────────────
    
    In the SOS page:
    1. Add an emergency contact with your email
    2. Click the "EMERGENCY" button
    3. Check your email inbox
    4. You should receive the emergency alert email
    
    If email doesn't arrive:
    - Check spam/junk folder
    - Check browser console for errors
    - Verify Template ID is correct
    - Verify to_email is valid
    - Try test endpoint: POST /api/alerts/test/email/

=============================================================================
  ALTERNATIVE: SIMPLE TEXT TEMPLATE
=============================================================================

If you prefer a simple text template, use:

SUBJECT:
🚨 EMERGENCY ALERT from {{user_name}}

BODY:
EMERGENCY ALERT!

{{user_name}} needs immediate help!

📍 Location: {{location}}
   Coordinates: {{latitude}}, {{longitude}}
   Map: {{map_url}}

📞 Contact:
   Name: {{user_name}}
   Email: {{user_email}}
   Phone: {{user_phone}}

⏰ Time: {{time}}

📝 Message: {{message}}

⚠️  RESPOND IMMEDIATELY
If you cannot help, contact emergency services in your area.

---
Women Safety Platform
Alert System

=============================================================================
  TROUBLESHOOTING
=============================================================================

Problem: "Invalid template ID"
  → Verify Template ID is correct
  → Check in Email Templates section
  → Copy the full ID exactly

Problem: "Invalid service ID"
  → Verify Service ID is correct
  → Check in Email Services section
  → Ensure service is active

Problem: Emails going to spam
  → Check email subject line (don't be too aggressive)
  → Ask recipients to whitelist sender
  → Use less HTML, more plain text
  → Check EmailJS reputation dashboard

Problem: Template variables not filling
  → Check variable spelling (case sensitive)
  → Use {{variable}} not {variable}
  → Ensure all required variables are sent
  → Check browser console for errors

Problem: No emails at all
  → Check all credentials are correct
  → Verify internet connection
  → Check if EmailJS is down (check status page)
  → Review browser console logs
  → Check EmailJS dashboard for failed sends

=============================================================================
  EXAMPLE: COMPLETE WORKING EMAIL
=============================================================================

When you trigger an SOS with this setup, you'll receive:

From: your-email@gmail.com
To: emergency-contact@example.com
Subject: 🚨 EMERGENCY ALERT - IMMEDIATE HELP NEEDED from Sarah

Body (rendered as HTML):

┌──────────────────────────────────────────────────────┐
│  🚨 EMERGENCY ALERT 🚨                               │
│                                                       │
│  Sarah needs IMMEDIATE help!                         │
│  You have been notified as an emergency contact.    │
│                                                       │
│  📍 LIVE LOCATION:                                   │
│     40.7128, -74.0060                                │
│     Coordinates: 40.7128, -74.0060                   │
│     [📺 OPEN LIVE MAP]  ← clickable link            │
│                                                       │
│  📞 CONTACT INFORMATION:                             │
│     Name: Sarah                                      │
│     Email: sarah@example.com                         │
│     Phone: +92-XXXX-XXXXXX                          │
│                                                       │
│  ⏰ ALERT TIME:                                      │
│     May 21, 2026, 3:45 PM UTC                       │
│                                                       │
│  📝 EMERGENCY MESSAGE:                               │
│     🚨 Emergency Alert!                              │
│     Sarah may be in danger.                         │
│     Live location: https://maps.google.com/...      │
│     Please contact immediately.                      │
│                                                       │
│  ⚠️  IMMEDIATE ACTION REQUIRED                        │
│     Contact Sarah immediately.                      │
│     If unsure about the situation, please contact   │
│     emergency services in your area.                │
│                                                       │
│  This email was sent by Women Safety Platform       │
│  Alert ID: 12345                                    │
└──────────────────────────────────────────────────────┘

=============================================================================
  NOTES
=============================================================================

• EmailJS free tier: 200 emails/month per email service
• Templates are account-wide, not per user
• Variables are case-sensitive: {{user_name}} NOT {{User_Name}}
• You can use conditional logic: {{#if photo_url}} ... {{/if}}
• Plain text works, HTML is better for mobile
• Test emails count against your monthly limit
• Keep sensitive data (IDs) secure, only in .env files

=============================================================================
*/
