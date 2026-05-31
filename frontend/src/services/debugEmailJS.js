/**
 * WOMEN SAFETY PLATFORM - EMAILJS DEBUGGING & TESTING UTILITY
 * 
 * Usage:
 * 1. Open browser console (F12)
 * 2. Copy-paste utility functions below
 * 3. Run commands like: debugEmailJS.test()
 */

import EmergencyService from './emergencyService';

export const debugEmailJS = {
  /**
   * Check configuration status
   */
  checkConfig() {
    console.log("%c=== EmailJS Configuration ===", "color: blue; font-weight: bold;");
    const status = EmergencyService.getConfigStatus();
    console.table(status);
    return status;
  },

  /**
   * Validate current environment
   */
  validateEnv() {
    console.log("%c=== Environment Validation ===", "color: blue; font-weight: bold;");
    try {
      EmergencyService.validateEmailJSConfig();
      console.log("%c✅ EmailJS configuration is valid", "color: green;");
      return true;
    } catch (error) {
      console.error("%c❌ Configuration error:", "color: red;", error.message);
      return false;
    }
  },

  /**
   * Check if contacts are available
   * @param {Array} contacts - User contacts array
   */
  checkContacts(contacts) {
    console.log("%c=== Contacts Validation ===", "color: blue; font-weight: bold;");
    if (!contacts || !Array.isArray(contacts)) {
      console.error("%c❌ Contacts is not an array", "color: red;");
      return [];
    }
    
    console.log(`Total contacts: ${contacts.length}`);
    
    const valid = EmergencyService.validateContacts(contacts);
    console.log(`Valid email contacts: ${valid.length}/${contacts.length}`);
    
    if (valid.length === 0) {
      console.warn("%c⚠️ No valid email contacts found!", "color: orange;");
    } else {
      console.table(valid.map(c => ({ name: c.name, email: c.email })));
    }
    
    return valid;
  },

  /**
   * Send a test email
   * @param {string} testEmail - Email to send test to
   * @param {Object} userData - Current user data
   */
  async sendTestEmail(testEmail, userData = {}) {
    console.log("%c=== Sending Test Email ===", "color: blue; font-weight: bold;");
    
    if (!testEmail) {
      console.error("%c❌ Test email required", "color: red;");
      return;
    }

    try {
      const result = await EmergencyService.sendTestEmail(testEmail, userData);
      if (result.success) {
        console.log("%c✅ Test email sent successfully!", "color: green;");
        console.log(`📧 Recipient: ${testEmail}`);
        console.log("⏱️ Check your inbox (may take 1-2 minutes)");
      } else {
        console.error("%c❌ Test email failed:", "color: red;", result.error);
      }
      return result;
    } catch (error) {
      console.error("%c❌ Error sending test email:", "color: red;", error);
    }
  },

  /**
   * Simulate full SOS alert
   * @param {Array} contacts - Emergency contacts
   * @param {Object} userData - Current user data
   * @param {Object} location - Location data
   */
  async simulateSOSAlert(contacts, userData, location = {}) {
    console.log("%c=== Simulating SOS Alert ===", "color: blue; font-weight: bold;");
    
    try {
      const params = {
        contacts: contacts,
        userData: userData || {
          name: "Test User",
          email: "test@example.com",
          phone: "+92-3000-000000"
        },
        location: location || {
          formatted: "Test Location",
          latitude: "40.7128",
          longitude: "-74.0060"
        },
        mapUrl: "https://maps.google.com",
        message: "🚨 Test Emergency Alert",
        photoUrl: ""
      };

      console.log("%cSending to contacts:", "color: purple;", {
        count: contacts?.length || 0,
        contacts: contacts
      });

      const result = await EmergencyService.sendEmergencyAlerts(params);
      
      console.log("%c=== Alert Result ===", "color: blue; font-weight: bold;");
      console.log(`✅ Successful: ${result.success}/${result.total}`);
      console.log(`❌ Failed: ${result.failed}/${result.total}`);
      
      if (result.errors.length > 0) {
        console.warn("%cErrors:", "color: orange;", result.errors);
      }
      
      console.table(result.results.map(r => ({
        email: r.contact,
        status: r.success ? "✅ Sent" : "❌ Failed",
        error: r.error || "None"
      })));
      
      return result;
    } catch (error) {
      console.error("%c❌ SOS Alert simulation failed:", "color: red;", error);
    }
  },

  /**
   * Full diagnostic report
   */
  async fullDiagnostic(contacts, userData) {
    console.log("%c╔══════════════════════════════════════════╗", "color: blue; font-weight: bold;");
    console.log("%c║  WOMEN SAFETY PLATFORM DIAGNOSTIC TEST  ║", "color: blue; font-weight: bold;");
    console.log("%c╚══════════════════════════════════════════╝", "color: blue; font-weight: bold;");
    
    // Step 1: Config
    console.log("\n%c[STEP 1] Checking Configuration", "color: green; font-weight: bold;");
    const configValid = this.validateEnv();
    
    if (!configValid) {
      console.error("%c⚠️ Configuration errors detected. Fix these first before testing.", "color: red;");
      return;
    }

    // Step 2: Contacts
    console.log("\n%c[STEP 2] Validating Contacts", "color: green; font-weight: bold;");
    const validContacts = this.checkContacts(contacts);
    
    if (validContacts.length === 0) {
      console.warn("%c⚠️ No valid email contacts. Add at least one email contact to your profile.", "color: orange;");
      return;
    }

    // Step 3: Test Email
    console.log("\n%c[STEP 3] Send Test Email", "color: green; font-weight: bold;");
    if (validContacts.length > 0) {
      const firstEmail = validContacts[0].email;
      console.log(`Sending test email to: ${firstEmail}`);
      await this.sendTestEmail(firstEmail, userData);
    }

    // Step 4: Summary
    console.log("\n%c╔══════════════════════════════════════════╗", "color: blue; font-weight: bold;");
    console.log("%c║         DIAGNOSTIC COMPLETE              ║", "color: blue; font-weight: bold;");
    console.log("%c╚══════════════════════════════════════════╝", "color: blue; font-weight: bold;");
    console.log("\n%cIf all tests passed, your email system is ready! ✅", "color: green; font-weight: bold;");
  },

  /**
   * Quick health check
   */
  healthCheck() {
    console.log("%c=== Quick Health Check ===", "color: blue; font-weight: bold;");
    
    try {
      EmergencyService.validateEmailJSConfig();
      console.log("%c✅ EmailJS configuration: OK", "color: green;");
      return true;
    } catch (error) {
      console.error("%c❌ EmailJS configuration: FAILED", "color: red;");
      console.error(error.message);
      return false;
    }
  },

  /**
   * Show console usage instructions
   */
  help() {
    console.log(`
%c╔════════════════════════════════════════════════════════╗
║     WOMEN SAFETY PLATFORM - DEBUG CONSOLE HELP       ║
╚════════════════════════════════════════════════════════╝

Available Functions:

1. debugEmailJS.checkConfig()
   → Check EmailJS environment variables

2. debugEmailJS.validateEnv()
   → Validate EmailJS setup

3. debugEmailJS.healthCheck()
   → Quick system health check

4. debugEmailJS.checkContacts(contactsArray)
   → Validate contact list
   → Example: debugEmailJS.checkContacts(userContacts)

5. debugEmailJS.sendTestEmail(email, userData)
   → Send test email to verify configuration
   → Example: debugEmailJS.sendTestEmail('test@gmail.com', currentUser)

6. debugEmailJS.simulateSOSAlert(contacts, userData, location)
   → Simulate full SOS alert
   → Example: debugEmailJS.simulateSOSAlert(contacts, user, locationData)

7. debugEmailJS.fullDiagnostic(contacts, userData)
   → Run complete diagnostic test
   → Example: debugEmailJS.fullDiagnostic(contacts, currentUser)

8. debugEmailJS.help()
   → Show this help message

═══════════════════════════════════════════════════════════

COMMON ISSUES & FIXES:

Problem: "VITE_EMAILJS_SERVICE_ID not configured"
Fix: Check frontend/.env has VITE_EMAILJS_SERVICE_ID

Problem: "No emergency contacts found"
Fix: Add at least 1 emergency contact with email to your profile

Problem: "Email not received"
Fix 1: Check EmailJS template "Send To" field is {{to_email}}
Fix 2: Check spam folder
Fix 3: Wait 1-2 minutes for delivery
Fix 4: Verify contact email is correct

Problem: "401 Unauthorized from EmailJS"
Fix: Check VITE_EMAILJS_USER_ID is correct

═══════════════════════════════════════════════════════════
`, "color: blue; font-weight: bold;");
  }
};

export default debugEmailJS;
