import emailjs from '@emailjs/browser';

const SERVICE_ID = import.meta.env.VITE_EMAILJS_SERVICE_ID;
const TEMPLATE_ID = import.meta.env.VITE_EMAILJS_TEMPLATE_ID;
const PUBLIC_KEY = import.meta.env.VITE_EMAILJS_USER_ID || import.meta.env.VITE_EMAILJS_PUBLIC_KEY || import.meta.env.VITE_EMAILJS_PUBLIC;

function ensureConfig() {
  if (!SERVICE_ID || !TEMPLATE_ID || !PUBLIC_KEY) {
    throw new Error('EmailJS is not configured. Set VITE_EMAILJS_SERVICE_ID, VITE_EMAILJS_TEMPLATE_ID and VITE_EMAILJS_USER_ID.');
  }
}

async function sendEmail(toEmail, templateParams) {
  ensureConfig();
  return emailjs.send(SERVICE_ID, TEMPLATE_ID, templateParams, PUBLIC_KEY);
}

async function sendToContacts(contacts = [], commonParams = {}) {
  // contacts: array of { name, email }
  const emailContacts = (contacts || []).filter((c) => c?.email && /.+@.+\..+/.test(c.email));
  if (emailContacts.length === 0) {
    return { success: 0, failed: 0, total: 0, errors: ['No valid email contacts'] };
  }

  const results = await Promise.all(
    emailContacts.map(async (c) => {
      const params = {
        to_name: c.name || c.email,
        to_email: c.email,
        ...commonParams,
      };
      try {
        await sendEmail(c.email, params);
        return { contact: c.email, success: true };
      } catch (err) {
        return { contact: c.email, success: false, error: err?.message || String(err) };
      }
    })
  );

  const success = results.filter((r) => r.success).length;
  const failed = results.filter((r) => !r.success).length;
  const errors = results.filter((r) => !r.success).map((r) => `${r.contact}: ${r.error}`);
  return { success, failed, total: results.length, errors, results };
}

export default {
  sendToContacts,
  sendEmail,
};
