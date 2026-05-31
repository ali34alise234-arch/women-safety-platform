import emailjs from "@emailjs/browser";

const EMAILJS_CONFIG = {
  serviceId: import.meta.env.VITE_EMAILJS_SERVICE_ID,
  templateId: import.meta.env.VITE_EMAILJS_TEMPLATE_ID,
  userId:
    import.meta.env.VITE_EMAILJS_USER_ID ||
    import.meta.env.VITE_EMAILJS_PUBLIC_KEY ||
    import.meta.env.VITE_EMAILJS_PUBLIC,
};

// Spam prevention: track last SOS alert time
const ALERT_COOLDOWN_MS = 30000; // 30 seconds
let lastAlertTime = 0;

/**
 * Validate email format
 * @param {string} email - Email to validate
 * @returns {boolean} - True if valid email format
 */
function isValidEmail(email) {
  if (!email || typeof email !== "string") return false;
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email.trim());
}

/**
 * Remove duplicate emails from array
 * @param {string[]} emails - Array of emails
 * @returns {string[]} - Unique emails
 */
function removeDuplicateEmails(emails) {
  return [...new Set(emails.map(e => e.trim().toLowerCase()))];
}

/**
 * Format debug log with timestamp
 * @param {string} level - Log level (INFO, ERROR, WARN, DEBUG)
 * @param {string} message - Log message
 * @param {*} data - Optional data to log
 */
function debugLog(level, message, data = null) {
  const timestamp = new Date().toLocaleTimeString();
  const prefix = `[${timestamp}] [EmailJS-${level}]`;
  if (data) {
    console.log(`${prefix} ${message}`, data);
  } else {
    console.log(`${prefix} ${message}`);
  }
}

export const EmergencyService = {
  /**
   * Check if enough time has passed since last alert to prevent spam
   */
  canSendAlert() {
    const now = Date.now();
    if (now - lastAlertTime < ALERT_COOLDOWN_MS) {
      debugLog("WARN", `Alert cooldown active. Remaining: ${Math.ceil((ALERT_COOLDOWN_MS - (now - lastAlertTime)) / 1000)}s`);
      return false;
    }
    lastAlertTime = now;
    return true;
  },

  /**
   * Get time remaining until next alert can be sent
   */
  getAlertCooldownRemaining() {
    const remaining = ALERT_COOLDOWN_MS - (Date.now() - lastAlertTime);
    return Math.max(0, remaining);
  },

  /**
   * Validate EmailJS configuration
   */
  validateEmailJSConfig() {
    debugLog("DEBUG", "Validating EmailJS configuration...");
    
    if (!EMAILJS_CONFIG.serviceId) {
      throw new Error("❌ VITE_EMAILJS_SERVICE_ID not configured. Check frontend/.env");
    }
    if (!EMAILJS_CONFIG.templateId) {
      throw new Error("❌ VITE_EMAILJS_TEMPLATE_ID not configured. Check frontend/.env");
    }
    if (!EMAILJS_CONFIG.userId) {
      throw new Error("❌ VITE_EMAILJS_USER_ID not configured. Check frontend/.env");
    }
    
    debugLog("DEBUG", "✅ EmailJS configuration valid");
  },

  /**
   * Format timestamp for email
   */
  formatTimestamp(date = new Date()) {
    return date.toLocaleString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      timeZoneName: "short",
    });
  },

  /**
   * Validate and filter emergency contacts
   * @param {Array} contacts - Raw contacts array
   * @returns {Array} - Valid contacts with email addresses
   */
  validateContacts(contacts) {
    debugLog("DEBUG", "Validating emergency contacts...", { total: contacts?.length || 0 });
    
    if (!contacts || !Array.isArray(contacts)) {
      debugLog("ERROR", "Contacts is not an array");
      return [];
    }

    const validContacts = contacts.filter(contact => {
      if (!contact) return false;
      if (!contact.email) {
        debugLog("DEBUG", `Skipping contact without email: ${contact.name || "Unknown"}`);
        return false;
      }
      if (!isValidEmail(contact.email)) {
        debugLog("WARN", `Invalid email format skipped: ${contact.email}`);
        return false;
      }
      return true;
    });

    debugLog("DEBUG", `Valid contacts: ${validContacts.length}/${contacts.length}`);
    return validContacts;
  },

  /**
   * Send emergency alerts to all contacts via EmailJS with full error handling
   * @param {Object} params
   * @param {Array} params.contacts - Emergency contacts with email addresses
   * @param {Object} params.userData - Current user data (name, email, phone)
   * @param {Object} params.location - Location data (latitude, longitude, formatted)
   * @param {string} params.mapUrl - Google Maps URL with live location
   * @param {string} params.message - Emergency message
   * @param {string} params.photoUrl - Optional photo URL
   * @returns {Promise<{success: number, failed: number, errors: string[], results: Array}>}
   */
  async sendEmergencyAlerts(params) {
    try {
      debugLog("INFO", "🚨 Starting emergency alert process...");
      
      // Validate configuration
      this.validateEmailJSConfig();

      const {
        contacts = [],
        userData = {},
        location = {},
        mapUrl = "",
        message = "🚨 Emergency Alert!",
        photoUrl = "",
      } = params;

      // DEBUG: Log current user info
      debugLog("DEBUG", "Current User:", {
        name: userData.name,
        email: userData.email,
        phone: userData.phone,
      });

      // Validate and filter contacts
      const emailContacts = this.validateContacts(contacts);
      
      if (emailContacts.length === 0) {
        const error = "No emergency contacts with valid email addresses found.";
        debugLog("ERROR", error);
        throw new Error(error);
      }

      // Remove duplicate emails
      const uniqueEmails = removeDuplicateEmails(emailContacts.map(c => c.email));
      debugLog("DEBUG", `Processing ${uniqueEmails.length} unique email addresses`);

      // DEBUG: Log all recipients
      emailContacts.forEach((contact, idx) => {
        debugLog("DEBUG", `Recipient ${idx + 1}:`, {
          name: contact.name,
          email: contact.email,
        });
      });

      const timestamp = this.formatTimestamp();
      
      // Build base parameters for all emails
      const baseParams = {
        user_name: userData.name || "Safety Platform User",
        user_email: userData.email || "No email provided",
        user_phone: userData.phone || "N/A",
        location: location.formatted || "Location unavailable",
        map_url: mapUrl || "https://maps.google.com/",
        message: message,
        time: timestamp,
        photo_url: photoUrl || "",
        latitude: location.latitude || "",
        longitude: location.longitude || "",
      };

      debugLog("DEBUG", "Email parameters prepared:", {
        has_location: !!location.formatted,
        has_photo: !!photoUrl,
        message_length: message?.length || 0,
      });

      // Send emails to each contact in parallel
      debugLog("INFO", `Sending emails to ${emailContacts.length} contact(s)...`);
      
      const emailPromises = emailContacts.map((contact, index) => {
        debugLog("DEBUG", `[${index + 1}/${emailContacts.length}] Sending to ${contact.email}...`);
        
        return emailjs
          .send(
            EMAILJS_CONFIG.serviceId,
            EMAILJS_CONFIG.templateId,
            {
              ...baseParams,
              to_email: contact.email,
              to_name: contact.name || contact.email,
            },
            EMAILJS_CONFIG.userId
          )
          .then((response) => {
            debugLog("DEBUG", `✅ Email sent to ${contact.email}`, {
              status: response.status,
              text: response.text,
            });
            return {
              contact: contact.email,
              name: contact.name,
              success: true,
              error: null,
              messageId: response.status,
            };
          })
          .catch((error) => {
            const errorMsg = error.message || JSON.stringify(error);
            debugLog("ERROR", `❌ Failed to send to ${contact.email}: ${errorMsg}`);
            return {
              contact: contact.email,
              name: contact.name,
              success: false,
              error: errorMsg,
              messageId: null,
            };
          });
      });

      const results = await Promise.all(emailPromises);

      // Analyze results
      const successCount = results.filter((r) => r.success).length;
      const failedCount = results.filter((r) => !r.success).length;
      const errors = results
        .filter((r) => !r.success)
        .map((r) => `${r.contact} (${r.name}): ${r.error}`);

      debugLog("INFO", "Email delivery summary:", {
        total: results.length,
        success: successCount,
        failed: failedCount,
      });

      if (successCount > 0) {
        debugLog("INFO", `✅ Successfully sent ${successCount}/${results.length} emergency alerts`);
      }

      if (failedCount > 0) {
        debugLog("ERROR", `❌ Failed to send ${failedCount}/${results.length} alerts:`, errors);
      }

      // Return comprehensive result
      return {
        success: successCount,
        failed: failedCount,
        total: emailContacts.length,
        errors,
        results,
        timestamp: timestamp,
        allSuccessful: failedCount === 0 && successCount > 0,
      };
    } catch (error) {
      const errorMsg = error?.message || String(error);
      debugLog("ERROR", `🚨 Emergency alert failed: ${errorMsg}`);
      throw error;
    }
  },

  /**
   * Send a test email to verify configuration
   * @param {string} testEmail - Email address to send test to
   * @param {Object} userData - User data for context
   * @returns {Promise<{success: boolean, message: string, error?: string}>}
   */
  async sendTestEmail(testEmail, userData = {}) {
    try {
      debugLog("INFO", "Sending test email...");
      
      this.validateEmailJSConfig();

      if (!testEmail || !isValidEmail(testEmail)) {
        throw new Error("Invalid test email address");
      }

      debugLog("DEBUG", "Test email recipient:", { email: testEmail });

      const result = await emailjs.send(
        EMAILJS_CONFIG.serviceId,
        EMAILJS_CONFIG.templateId,
        {
          to_email: testEmail,
          to_name: "Test Recipient",
          user_name: userData.name || "Test User",
          user_email: userData.email || "test@example.com",
          user_phone: userData.phone || "N/A",
          location: "Test Location",
          map_url: "https://maps.google.com",
          message: "🧪 This is a test email from Women Safety Platform",
          time: this.formatTimestamp(),
          photo_url: "",
          latitude: "0",
          longitude: "0",
        },
        EMAILJS_CONFIG.userId
      );

      debugLog("INFO", "✅ Test email sent successfully", { response: result.status });
      return {
        success: true,
        message: `Test email sent to ${testEmail}. Check your inbox (may take 1-2 minutes).`,
      };
    } catch (error) {
      const errorMsg = error?.message || String(error);
      debugLog("ERROR", `Test email failed: ${errorMsg}`);
      return {
        success: false,
        message: "Test email failed",
        error: errorMsg,
      };
    }
  },

  /**
   * Get configuration status for debugging
   * @returns {Object} - Configuration status
   */
  getConfigStatus() {
    return {
      serviceId: EMAILJS_CONFIG.serviceId ? "✅ Configured" : "❌ Missing",
      templateId: EMAILJS_CONFIG.templateId ? "✅ Configured" : "❌ Missing",
      userId: EMAILJS_CONFIG.userId ? "✅ Configured" : "❌ Missing",
      values: {
        serviceId: EMAILJS_CONFIG.serviceId,
        templateId: EMAILJS_CONFIG.templateId,
        userId: EMAILJS_CONFIG.userId,
      }
    };
  },

  /**
   * Clear spam cooldown (for testing only)
   */
  clearCooldown() {
    lastAlertTime = 0;
    debugLog("DEBUG", "Alert cooldown cleared");
  }
};

export default EmergencyService;
