import logging
import random
import string
import smtplib
from django.core.mail import get_connection, send_mail
from django.conf import settings
from email.utils import parseaddr, formataddr

logger = logging.getLogger(__name__)


def generate_otp(length=6):
    return "".join(random.choices(string.digits, k=length))


def send_system_email(subject, message, recipients):
    if not settings.EMAIL_HOST_USER or not settings.EMAIL_HOST_PASSWORD:
        if settings.DEBUG:
            logger.warning(
                "Email delivery blocked: missing EMAIL_HOST_USER or EMAIL_HOST_PASSWORD. Falling back to console backend in DEBUG mode."
            )
            from_email = settings.DEFAULT_FROM_EMAIL
            headers = {}
            connection = get_connection(backend="django.core.mail.backends.console.EmailBackend")
        else:
            logger.error("Email delivery blocked: missing EMAIL_HOST_USER or EMAIL_HOST_PASSWORD")
            raise ValueError("Missing SMTP credentials for sending email.")
    else:
        display_name, default_email = parseaddr(settings.DEFAULT_FROM_EMAIL)
        from_email = settings.DEFAULT_FROM_EMAIL

        if settings.EMAIL_HOST_USER and settings.EMAIL_HOST_USER not in default_email:
            display_name = display_name or "Women Safety"
            from_email = formataddr((display_name, settings.EMAIL_HOST_USER))
            logger.debug(
                "Adjusting From header to preserve display name and use SMTP account: %s",
                from_email,
            )

        headers = {"Reply-To": settings.EMAIL_HOST_USER}
        logger.debug(
            "Preparing SMTP connection host=%s port=%s use_tls=%s use_ssl=%s user=%s",
            settings.EMAIL_HOST,
            settings.EMAIL_PORT,
            settings.EMAIL_USE_TLS,
            settings.EMAIL_USE_SSL,
            settings.EMAIL_HOST_USER,
        )

        connection = get_connection(
            backend=settings.EMAIL_BACKEND,
            username=settings.EMAIL_HOST_USER,
            password=settings.EMAIL_HOST_PASSWORD,
            host=settings.EMAIL_HOST,
            port=settings.EMAIL_PORT,
            use_tls=settings.EMAIL_USE_TLS,
            use_ssl=settings.EMAIL_USE_SSL,
            timeout=getattr(settings, "EMAIL_TIMEOUT", None),
        )

    try:
        connection.open()
        logger.debug(
            "SMTP connection opened using backend %s (%s)",
            connection.__class__.__name__,
            type(connection),
        )
    except Exception as exc:
        logger.exception("Failed to open SMTP connection: %s", exc)
        raise

    try:
        send_mail(
            subject,
            message,
            from_email,
            recipients,
            connection=connection,
            fail_silently=False,
            headers=headers,
        )
        logger.debug(
            "Email sent to %s via SMTP host %s with from=%s",
            recipients,
            settings.EMAIL_HOST,
            from_email,
        )
        return True
    except smtplib.SMTPAuthenticationError as exc:
        logger.exception("SMTP authentication failed for %s", settings.EMAIL_HOST_USER)
        raise
    except smtplib.SMTPRecipientsRefused as exc:
        logger.exception("SMTP recipient refused: %s", recipients)
        raise
    except Exception as exc:
        logger.exception("Primary email delivery failed for %s", recipients)
        if settings.DEBUG:
            logger.warning("Falling back to console email backend in DEBUG mode.")
            fallback_connection = get_connection(backend="django.core.mail.backends.console.EmailBackend")
            send_mail(
                subject,
                message,
                from_email,
                recipients,
                connection=fallback_connection,
                fail_silently=False,
                headers=headers,
            )
            return True
        raise
