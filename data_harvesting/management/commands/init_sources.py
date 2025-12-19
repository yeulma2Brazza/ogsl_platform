from django.core.management.base import BaseCommand
from data_harvesting.models import DataSource

class Command(BaseCommand):
    help = 'Initialise les sources de données CKAN'

    def handle(self, *args, **options):
        sources = [
            {
                'name': 'OPENGOUV',
                'api_url': 'https://open.canada.ca/data/api/3/action/'
            },
            {
                'name': 'CANWIN',
                'api_url': 'https://canwin-datahub.ad.umanitoba.ca/api/3/action/'
            },
            {
                'name': 'DONNEES_QC',
                'api_url': 'https://www.donneesquebec.ca/recherche/api/3/action/'
            },
            {
                'name': 'BOREALIS',
                'api_url': 'https://borealisdata.ca/api/3/action/'
            },
        ]
        
        for source_data in sources:
            source, created = DataSource.objects.get_or_create(
                name=source_data['name'],
                defaults={'api_url': source_data['api_url']}
            )
            
            if created:
                self.stdout.write(self.style.SUCCESS(
                    f"✅ Source créée: {source.name}"
                ))
            else:
                self.stdout.write(self.style.WARNING(
                    f"⚠️  Source existante: {source.name}"
                ))