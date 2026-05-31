import os
import django

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'safety_platform.settings')
django.setup()

from apps.accounts.models import User

# Create test user if doesn't exist
if not User.objects.filter(email='test@example.com').exists():
    user = User.objects.create_user(
        email='test@example.com',
        password='test1234',
        name='Test User',
        phone='9876543210'
    )
    print("✓ Test user created")
else:
    print("✓ Test user already exists")

print("\n📱 Login with:")
print("   Email: test@example.com")
print("   Password: test1234")
