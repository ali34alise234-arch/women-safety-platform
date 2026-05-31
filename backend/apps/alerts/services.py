import logging
from django.conf import settings
from django.core.mail import get_connection, send_mail, EmailMultiAlternatives
from common.utils import send_system_email
from .models import Alert, EventLog
from apps.contacts.models import EmergencyContact

logger = logging.getLogger(__name__)

try:
    from twilio.rest import Client
except ImportError:
    Client = None

class AlertService:
    @staticmethod
    def create_alert(user, validated_data):
        alert = Alert.objects.create(user=user, **validated_data)
        logger.debug("Created alert for user %s with data %s", user.pk, {
            "location": validated_data.get("location"),
            "latitude": validated_data.get("latitude"),
            "longitude": validated_data.get("longitude"),
            "location_link": validated_data.get("location_link"),
            "map_url": validated_data.get("map_url"),
        })
        AlertService.log_event(user, "sos_triggered", f"SOS created with status {alert.status}")
        return alert

    @staticmethod
    def _get_email_connection():
        has_smtp = bool(settings.EMAIL_HOST_USER and settings.EMAIL_HOST_PASSWORD)
        if has_smtp:
            return get_connection(
                backend=settings.EMAIL_BACKEND,
                username=settings.EMAIL_HOST_USER,
                password=settings.EMAIL_HOST_PASSWORD,
                host=settings.EMAIL_HOST,
                port=settings.EMAIL_PORT,
                use_tls=settings.EMAIL_USE_TLS,
                use_ssl=settings.EMAIL_USE_SSL,
                timeout=getattr(settings, "EMAIL_TIMEOUT", None),
            )

        if settings.DEBUG:
            logger.warning("SMTP credentials are not configured; using console email backend in DEBUG mode.")
            return get_connection(backend="django.core.mail.backends.console.EmailBackend")

        logger.warning("SMTP credentials are missing; cannot send email alerts.")
        return None

    @staticmethod
    def send_email_alert_html(user, location_link, message, recipients, photo_url=None):
        """Send HTML-formatted emergency alert email to contacts.
        
        Args:
            user: The user sending the alert
            location_link: Google Maps URL or location string
            message: Emergency message text
            recipients: List of email addresses
            photo_url: Optional URL to emergency photo
            
        Returns:
            bool: True if at least one email was sent successfully
        """
        if not recipients:
            logger.warning("No recipients provided for email alert")
            return False

        connection = AlertService._get_email_connection()
        if connection is None:
            return False

        subject = "🚨 Emergency SOS Alert"
        
        # Create HTML email body
        html_content = f"""
        <html>
        <head>
            <style>
                body {{ font-family: Arial, sans-serif; }}
                .container {{ max-width: 600px; margin: 0 auto; padding: 20px; }}
                .header {{ background-color: #ff4444; color: white; padding: 20px; border-radius: 5px; text-align: center; }}
                .header h2 {{ margin: 0; font-size: 28px; }}
                .content {{ margin-top: 20px; padding: 15px; background-color: #f9f9f9; border-left: 4px solid #ff4444; }}
                .location-box {{ margin: 15px 0; padding: 15px; background-color: #fff; border: 1px solid #ddd; border-radius: 5px; }}
                .location-box p {{ margin: 5px 0; }}
                .location-box strong {{ color: #ff4444; }}
                .button {{ display: inline-block; background-color: #ff4444; color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px; margin-top: 10px; }}
                .footer {{ margin-top: 20px; font-size: 12px; color: #666; text-align: center; }}
            </style>
        </head>
        <body>
            <div class="container">
                <div class="header">
                    <h2>🚨 EMERGENCY SOS ALERT</h2>
                </div>
                
                <div class="content">
                    <h3>Emergency Alert!</h3>
                    <p><strong>{user.name or 'A user'}</strong> may be in danger and has triggered the SOS emergency system.</p>
                    
                    <p><strong>Emergency Message:</strong></p>
                    <p style="background-color: #fffacd; padding: 10px; border-radius: 3px;">{message}</p>
                    
                    <div class="location-box">
                        <p><strong>📍 Live Location:</strong></p>
        """
        
        if location_link:
            html_content += f'<p><a href="{location_link}" class="button">View Live Location</a></p>'
        else:
            html_content += '<p>Location not available</p>'
        
        html_content += """
                    </div>
                    
                    <div class="location-box">
                        <p><strong>📞 Contact Information:</strong></p>
        """
        
        if user.phone:
            html_content += f"<p>Phone: {user.phone}</p>"
        
        html_content += f"""
                        <p>Email: {user.email}</p>
                    </div>
                    
                    <p><strong>⏰ Alert Time:</strong> {alert_time := __import__('django.utils.timezone', fromlist=['now']).now().strftime('%Y-%m-%d %H:%M:%S UTC')}</p>
                    
                    <p style="color: #ff4444; font-weight: bold; margin-top: 20px;">
                        ⚠️ PLEASE CONTACT OR ASSIST IMMEDIATELY
                    </p>
                </div>
                
                <div class="footer">
                    <p>This is an automated emergency alert from Women Safety Platform.</p>
                    <p>If you received this in error, please disregard this message.</p>
                </div>
            </div>
        </body>
        </html>
        """
        
        # Plain text fallback
        text_content = f"""
EMERGENCY SOS ALERT

{user.name or 'A user'} may be in danger and has triggered the emergency system.

Emergency Message: {message}

📍 Live Location: {location_link or 'Location not available'}

📞 Phone: {user.phone or 'N/A'}
Email: {user.email}

⏰ Alert Time: {__import__('django.utils.timezone', fromlist=['now']).now().isoformat()}

PLEASE CONTACT OR ASSIST IMMEDIATELY
        """

        if not recipients:
            logger.warning("No recipients provided for HTML email alert")
            return False

        sent = 0
        failures = []
        for recipient in recipients:
            try:
                msg = EmailMultiAlternatives(
                    subject=subject,
                    body=text_content,
                    from_email=settings.DEFAULT_FROM_EMAIL,
                    to=[recipient],
                    connection=connection,
                )
                msg.attach_alternative(html_content, "text/html")
                msg.send(fail_silently=False)
                logger.info("HTML email alert sent to %s", recipient)
                sent += 1
            except Exception as exc:
                failures.append(f"{recipient}: {str(exc)}")
                logger.exception("HTML email alert failed for %s: %s", recipient, exc)

        if failures:
            logger.warning("HTML email alert failures: %s", "; ".join(failures))

        return sent > 0

    @staticmethod
    def send_email_alert(user, alert, contacts):
        subject = "Emergency Alert from Women Safety Platform"
        body = (
            "🚨 EMERGENCY ALERT!\n\n"
            f"{user.name} may be in danger.\n\n"
            f"📞 Phone: {user.phone or 'N/A'}\n"
            f"📍 Live Location: {alert.location_link or alert.map_url or alert.location}\n"
            f"⏰ Time: {alert.created_at.isoformat()}\n\n"
            f"Message: {alert.message}\n"
        )
        recipients = [contact.email for contact in contacts if contact.email]
        if not recipients:
            logger.warning("No emergency contact email addresses available for user %s", user.pk)
            AlertService.log_event(user, "email_failed", "No emergency contact emails available")
            return False

        connection = AlertService._get_email_connection()
        if connection is None:
            AlertService.log_event(user, "email_failed", "SMTP credentials missing")
            return False

        sent = 0
        failures = []

        for recipient in recipients:
            try:
                send_mail(subject, body, settings.DEFAULT_FROM_EMAIL, [recipient], connection=connection, fail_silently=False)
                AlertService.log_event(user, "email_sent", f"Email alert delivered to {recipient}")
                sent += 1
            except Exception as exc:
                failure_detail = f"{recipient}: {str(exc)}"
                failures.append(failure_detail)
                logger.exception("Email alert failed for %s: %s", recipient, exc)
                AlertService.log_event(user, "email_failed", failure_detail)

        if failures:
            logger.warning("Email alert failures for user %s: %s", user.pk, "; ".join(failures))

        return sent > 0

    @staticmethod
    def _normalize_whatsapp_number(number, default_country_code=""):
        if not number:
            return None
        digits = "".join([ch for ch in number if ch.isdigit()])
        if not digits:
            return None
        # Determine a country code to use (prefer provided default, then settings.WHATSAPP_DEFAULT_COUNTRY_CODE,
        # and finally infer from configured WhatsApp/Twilio number)
        from django.conf import settings as _settings
        cc = (default_country_code or _settings.WHATSAPP_DEFAULT_COUNTRY_CODE or "").lstrip("+")
        if not cc:
            from_num = (_settings.WHATSAPP_FROM_NUMBER or _settings.TWILIO_WHATSAPP_NUMBER or "")
            from_digits = "".join([c for c in from_num if c.isdigit()])
            if from_digits and len(from_digits) > 10:
                cc = from_digits[: len(from_digits) - 10]

        # If it's a local number starting with 0, require a country code to normalize safely
        if digits.startswith("0"):
            if cc:
                digits = cc + digits.lstrip("0")
            else:
                return None

        # If it's a 10-digit number and we have a country code, prepend it
        if len(digits) == 10 and cc:
            digits = cc + digits

        # Ensure the number is returned in E.164-style with leading plus
        if not digits.startswith("+"):
            digits = "+" + digits

        return digits

    @staticmethod
    def send_whatsapp_alert(user, alert, contacts):
        if settings.WHATSAPP_ENABLED and Client is not None:
            return AlertService._send_whatsapp_via_twilio(user, alert, contacts)

        if settings.WHATSAPP_DEMO_ENABLED:
            sent = 0
            for contact in contacts:
                if contact.whatsapp or contact.phone:
                    sent += 1
            if sent > 0:
                AlertService.log_event(user, "whatsapp_failed", f"WhatsApp demo fallback used for {sent} contacts")
            else:
                AlertService.log_event(user, "whatsapp_failed", "WhatsApp demo fallback: no contact numbers available")
            return False

        logger.warning("WhatsApp alerts are disabled or unavailable. Enable WHATSAPP_ENABLED and configure Twilio credentials.")
        AlertService.log_event(user, "whatsapp_failed", "WhatsApp alert skipped due to missing Twilio configuration")
        return False

    @staticmethod
    def _send_whatsapp_via_twilio(user, alert, contacts):
        account_sid = getattr(settings, 'TWILIO_ACCOUNT_SID', None) or getattr(settings, 'WHATSAPP_ACCOUNT_SID', None)
        auth_token = getattr(settings, 'TWILIO_AUTH_TOKEN', None) or getattr(settings, 'WHATSAPP_AUTH_TOKEN', None)
        whatsapp_from = getattr(settings, 'TWILIO_WHATSAPP_NUMBER', None) or getattr(settings, 'WHATSAPP_FROM_NUMBER', None)
        # sanitize whatsapp_from: allow values like 'whatsapp:+123...' or '+123...' or '123...'
        if whatsapp_from and isinstance(whatsapp_from, str) and whatsapp_from.startswith("whatsapp:"):
            whatsapp_from = whatsapp_from.split(":", 1)[1]
        if whatsapp_from and not whatsapp_from.startswith("+"):
            # attempt to keep as E.164; if a default country code exists, prepend it
            cc = getattr(settings, "WHATSAPP_DEFAULT_COUNTRY_CODE", "") or ""
            if cc and not cc.startswith("+"):
                cc = "+" + cc
            if cc and whatsapp_from.startswith("0"):
                whatsapp_from = cc + whatsapp_from.lstrip("0")
            elif cc and len(whatsapp_from) == 10:
                whatsapp_from = cc + whatsapp_from
            else:
                whatsapp_from = "+" + whatsapp_from

        if not account_sid or not auth_token or not whatsapp_from:
            logger.warning("WhatsApp credentials are missing; cannot send WhatsApp alerts.")
            AlertService.log_event(user, "whatsapp_failed", "Missing Twilio WhatsApp credentials")
            return False
        if Client is None:
            logger.warning("Twilio client not installed; cannot send WhatsApp alerts.")
            AlertService.log_event(user, "whatsapp_failed", "Twilio client not installed")
            return False

        client = Client(account_sid, auth_token)
        body = (
            "🚨 EMERGENCY ALERT!\n\n"
            f"{user.name or 'A user'} may be in danger.\n\n"
            f"📞 Phone: {user.phone or 'N/A'}\n"
            f"📍 Live Location: {alert.location_link or alert.map_url or alert.location}\n"
            f"⏰ Time: {alert.created_at.isoformat()}\n\n"
            f"Message: {alert.message}\n\n"
            "Please contact immediately."
        )
        media_url = None
        if isinstance(alert.metadata, dict):
            media_url = alert.metadata.get("photo_url")

        sent = 0
        failures = []
        for contact in contacts:
            raw_number = contact.whatsapp or contact.phone
            normalized = AlertService._normalize_whatsapp_number(raw_number, settings.WHATSAPP_DEFAULT_COUNTRY_CODE)
            if not normalized:
                continue
            whatsapp_to = f"whatsapp:{normalized}"
            # Debug logging before sending
            logger.info("Selected Contact: %s", getattr(contact, 'name', '<unknown>'))
            logger.info("Sending To: %s", whatsapp_to)
            logger.info("Message: %s", body[:1000])
            try:
                message_kwargs = {
                    "body": body,
                    "from_": f"whatsapp:{whatsapp_from}",
                    "to": whatsapp_to,
                }
                if media_url:
                    message_kwargs["media_url"] = [media_url]
                message = client.messages.create(**message_kwargs)
                sent += 1
                logger.info("WhatsApp alert sent to %s, sid=%s", whatsapp_to, message.sid)
            except Exception as exc:
                failures.append(str(exc))
                logger.exception("WhatsApp send failed to %s: %s", whatsapp_to, exc)

        if sent > 0:
            AlertService.log_event(user, "whatsapp_sent", f"WhatsApp alert delivered to {sent} contacts")
        if failures:
            AlertService.log_event(user, "whatsapp_failed", "; ".join(failures))

        return sent > 0

    @staticmethod
    def send_whatsapp_message_raw(user, body, raw_numbers):
        """Send a WhatsApp message via Twilio to a list of raw phone numbers.
        Returns True if at least one message was sent successfully.
        """
        account_sid = getattr(settings, 'TWILIO_ACCOUNT_SID', None) or getattr(settings, 'WHATSAPP_ACCOUNT_SID', None)
        auth_token = getattr(settings, 'TWILIO_AUTH_TOKEN', None) or getattr(settings, 'WHATSAPP_AUTH_TOKEN', None)
        whatsapp_from = getattr(settings, 'TWILIO_WHATSAPP_NUMBER', None) or getattr(settings, 'WHATSAPP_FROM_NUMBER', None)

        if not account_sid or not auth_token or not whatsapp_from:
            logger.warning("Twilio credentials missing for raw send: sid=%s from=%s", account_sid, whatsapp_from)
            AlertService.log_event(user, "whatsapp_failed", "Missing Twilio credentials for raw send")
            return False
        if Client is None:
            logger.warning("Twilio client not installed; cannot perform raw WhatsApp send.")
            AlertService.log_event(user, "whatsapp_failed", "Twilio client not installed for raw send")
            return False

        client = Client(account_sid, auth_token)
        sent = 0
        failures = []
        for raw in raw_numbers:
            normalized = AlertService._normalize_whatsapp_number(raw, settings.WHATSAPP_DEFAULT_COUNTRY_CODE)
            if not normalized:
                failures.append(f"invalid-number:{raw}")
                continue
            to = f"whatsapp:{normalized}"
            logger.info("Raw send -> Sending To: %s", to)
            try:
                message = client.messages.create(body=body, from_=f"whatsapp:{whatsapp_from}", to=to)
                sent += 1
                logger.info("WhatsApp test message sent to %s sid=%s", to, getattr(message, 'sid', '<no-sid>'))
            except Exception as exc:
                failures.append(str(exc))
                logger.exception("WhatsApp test send failed to %s: %s", to, exc)

        if sent > 0:
            AlertService.log_event(user, "whatsapp_sent", f"WhatsApp messages delivered to {sent} contacts")
        if failures:
            AlertService.log_event(user, "whatsapp_failed", "; ".join(failures))

        return sent > 0

    @staticmethod
    def get_user_contacts(user):
        # Return ordered contacts newest-first for deterministic selection
        return EmergencyContact.objects.filter(user=user).order_by("-updated_at", "-created_at")

    @staticmethod
    def get_saved_emergency_contacts(user):
        """Alias for saved emergency contacts retrieval."""
        return AlertService.get_user_contacts(user)

    @staticmethod
    def log_event(user, event_type, detail=""):
        EventLog.objects.create(user=user, event_type=event_type, detail=detail)
    
    @staticmethod
    def format_phone_number(number, default_country_code=None):
        """Public wrapper that returns an E.164 formatted phone number or raises ValueError."""
        normalized = AlertService._normalize_whatsapp_number(number, default_country_code or settings.WHATSAPP_DEFAULT_COUNTRY_CODE)
        if not normalized:
            raise ValueError(f"Unable to normalize phone number: {number}")
        return normalized
