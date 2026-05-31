import os
import logging
from django.shortcuts import get_object_or_404
from rest_framework.views import APIView
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework import status

from .models import Conversation, Message
from .serializers import ConversationSerializer, MessageSerializer

logger = logging.getLogger(__name__)


def generate_ai_response(user_text, user=None):
    # Optional OpenAI integration if available
    openai_api_key = os.getenv("OPENAI_API_KEY")
    if openai_api_key:
        try:
            import openai

            openai.api_key = openai_api_key
            resp = openai.ChatCompletion.create(
                model=os.getenv("OPENAI_MODEL", "gpt-3.5-turbo"),
                messages=[{"role": "user", "content": user_text}],
                max_tokens=250,
            )
            return resp.choices[0].message.content.strip()
        except Exception as e:
            logger.exception("OpenAI call failed")

    # Fallback simple rule-based replies for offline mode
    text = user_text.lower()
    attacking_words = ["attack", "assault", "rob", "mug", "threat", "danger", "unsafe", "hit", "strike", "violence"]
    if "following" in text or "follow" in text or "stalk" in text:
        return "Stay in a busy, well-lit place and avoid isolated areas. Use the SOS feature immediately, keep your phone ready, and notify someone you trust."
    if "sos" in text or "help me" in text or "emergency" in text:
        return "Open the SOS screen and trigger the alarm. Share your live location with your emergency contacts and dial your local emergency number if you are in immediate danger."
    if "call" in text or "police" in text or "911" in text:
        return "If you are under threat, call local emergency services right away. Use the SOS feature to send your location and keep a safe distance until help arrives."
    if any(word in text for word in attacking_words) or "prevent" in text or "avoid" in text:
        return (
            "If someone is trying to attack you, stay aware of your surroundings and move toward crowded areas. "
            "Trust your instincts, keep your phone accessible, and use noise or lights to draw attention. "
            "If possible, leave the situation immediately and contact emergency services or a trusted contact."
        )
    if "safe" in text or "safety" in text or "protect" in text:
        return (
            "Practice personal safety by staying in public places, telling someone your plans, and avoiding unknown routes at night. "
            "Keep your phone charged, share your location with trusted contacts, and use the SOS feature when you feel unsafe."
        )
    return "I'm here to help. Be specific about the situation, and I'll give you actionable safety advice."


class ChatView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        # Return latest conversation or create one
        conv = Conversation.objects.filter(user=request.user).order_by("-created_at").first()
        if not conv:
            conv = Conversation.objects.create(user=request.user)
        serializer = ConversationSerializer(conv)
        return Response(serializer.data)

    def post(self, request):
        text = request.data.get("message")
        if not text:
            return Response({"detail": "message is required"}, status=status.HTTP_400_BAD_REQUEST)

        conv = Conversation.objects.filter(user=request.user).order_by("-created_at").first()
        if not conv:
            conv = Conversation.objects.create(user=request.user)

        user_msg = Message.objects.create(conversation=conv, sender=Message.SENDER_USER, content=text)

        try:
            ai_text = generate_ai_response(text, user=request.user)
            assistant_msg = Message.objects.create(conversation=conv, sender=Message.SENDER_ASSISTANT, content=ai_text)
            return Response({"assistant": MessageSerializer(assistant_msg).data}, status=status.HTTP_201_CREATED)
        except Exception as e:
            logger.exception("AI generation failed")
            return Response({"detail": "AI generation failed"}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


class ClearView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        Conversation.objects.filter(user=request.user).delete()
        return Response({"detail": "cleared"})
