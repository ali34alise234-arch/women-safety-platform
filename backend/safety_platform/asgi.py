import os
from django.core.asgi import get_asgi_application

from channels.routing import ProtocolTypeRouter, URLRouter
from channels.auth import AuthMiddlewareStack
from .token_auth_middleware import TokenAuthMiddleware
import django

os.environ.setdefault("DJANGO_SETTINGS_MODULE", "safety_platform.settings")
django.setup()

from safety_platform.routing import websocket_urlpatterns

application = ProtocolTypeRouter({
	"http": get_asgi_application(),
	# Use TokenAuthMiddleware to allow JWT token authentication via ?token=... for websocket
	"websocket": TokenAuthMiddleware(AuthMiddlewareStack(URLRouter(websocket_urlpatterns))),
})
