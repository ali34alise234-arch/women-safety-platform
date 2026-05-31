from django.core.management.base import BaseCommand
from apps.alerts import mesh_service

class Command(BaseCommand):
    help = 'Mark inactive mesh peers as inactive based on heartbeat timeout'

    def handle(self, *args, **options):
        removed = mesh_service.remove_inactive_peers()
        self.stdout.write(self.style.SUCCESS(f'Pruned {removed} inactive mesh peers'))
