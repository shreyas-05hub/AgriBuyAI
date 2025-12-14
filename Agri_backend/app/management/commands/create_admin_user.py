from django.core.management.base import BaseCommand
from django.contrib.auth import get_user_model
from django.conf import settings

User = get_user_model()

class Command(BaseCommand):
    def handle(self, *args, **kwargs):
        username = settings.DJANGO_ADMIN_USERNAME
        password = settings.DJANGO_ADMIN_PASSWORD
        email = settings.DJANGO_ADMIN_EMAIL

        if not username or not password:
            self.stdout.write("Admin credentials not found in environment variables.")
            return

        if not User.objects.filter(username=username).exists():
            User.objects.create_superuser(username=username, email=email, password=password)
            self.stdout.write(self.style.SUCCESS(f"Admin user '{username}' created!"))
        else:
            self.stdout.write("Admin user already exists.")