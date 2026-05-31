@echo off
cd /d "d:\website project\backend"
".\.venv\Scripts\python.exe" -c "import os; keys=['DJANGO_DEBUG','EMAIL_HOST','EMAIL_PORT','EMAIL_USE_TLS','EMAIL_USE_SSL','EMAIL_HOST_USER','EMAIL_HOST_PASSWORD','DEFAULT_FROM_EMAIL','WHATSAPP_ENABLED','WHATSAPP_ACCOUNT_SID','WHATSAPP_AUTH_TOKEN','WHATSAPP_FROM_NUMBER']; print('\n'.join([f'{k}={'SET' if os.getenv(k) else 'UNSET'}' for k in keys]))"