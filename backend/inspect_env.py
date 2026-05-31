import os
keys = [
    'DJANGO_DEBUG',
    'EMAIL_HOST',
    'EMAIL_PORT',
    'EMAIL_USE_TLS',
    'EMAIL_USE_SSL',
    'EMAIL_HOST_USER',
    'EMAIL_HOST_PASSWORD',
    'DEFAULT_FROM_EMAIL',
    'WHATSAPP_ENABLED',
    'WHATSAPP_ACCOUNT_SID',
    'WHATSAPP_AUTH_TOKEN',
    'WHATSAPP_FROM_NUMBER',
]
for k in keys:
    v = os.getenv(k)
    print(f"{k}={'SET' if v else 'UNSET'}")
