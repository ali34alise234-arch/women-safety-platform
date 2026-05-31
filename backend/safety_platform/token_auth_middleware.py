from urllib.parse import parse_qs
from django.contrib.auth.models import AnonymousUser
from channels.db import database_sync_to_async
from django.contrib.auth import get_user_model
from rest_framework_simplejwt.backends import TokenBackend
from django.conf import settings

User = get_user_model()

class TokenAuthMiddleware:
    """Custom middleware that parses a `token` query param (JWT) and authenticates the user for WebSocket scope."""

    def __init__(self, inner):
        self.inner = inner

    def __call__(self, scope):
        return TokenAuthMiddlewareInstance(scope, self.inner)


class TokenAuthMiddlewareInstance:
    def __init__(self, scope, inner):
        self.scope = dict(scope)
        self.inner = inner

    async def __call__(self, receive, send):
        # parse token from query string
        try:
            qs = self.scope.get("query_string", b"").decode()
            params = parse_qs(qs)
            token = params.get("token", [None])[0]
        except Exception:
            token = None

        if token:
            try:
                backend = TokenBackend(signing_key=settings.SECRET_KEY, algorithm=settings.SIMPLE_JWT.get("ALGORITHM", "HS256"))
                data = backend.decode(token, verify=True)
                user_id = data.get("user_id") or data.get("user_id")
                if user_id:
                    user = await database_sync_to_async(User.objects.get)(id=user_id)
                    self.scope["user"] = user
                else:
                    self.scope["user"] = AnonymousUser()
            except Exception:
                self.scope["user"] = AnonymousUser()
        else:
            # leave other auth middlewares to set user (session-based)
            self.scope["user"] = self.scope.get("user", AnonymousUser())

        return await self.inner(self.scope, receive, send)
