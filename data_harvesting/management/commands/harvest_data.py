from django.core.management.base import BaseCommand
from data_harvesting.models import DataSource, Dataset, Resource, HarvestingLog
from data_harvesting.harvester import CKANHarvester
from django.utils import timezone
from datetime import datetime

class Command(BaseCommand):
    help = 'Moissonne les données des catalogues CKAN'

    def add_arguments(self, parser):
        parser.add_argument(
            '--source',
            type=str,
            help='Source spécifique à moissonner (OPENGOUV, CANWIN, DONNEES_QC, BOREALIS)'
        )
        parser.add_argument(
            '--keywords',
            type=str,
            help='Mots-clés séparés par des virgules'
        )
        parser.add_argument(
            '--limit',
            type=int,
            default=10,
            help='Nombre maximum de datasets à récupérer (défaut: 10)'
        )

    def handle(self, *args, **options):
        source_name = options.get('source')
        keywords = options.get('keywords')
        limit = options.get('limit')
        
        if keywords:
            keywords = [k.strip() for k in keywords.split(',')]
        
        # Déterminer les sources à moissonner
        if source_name:
            sources = DataSource.objects.filter(name=source_name, is_active=True)
            if not sources.exists():
                self.stdout.write(self.style.ERROR(
                    f"❌ Source '{source_name}' non trouvée ou inactive"
                ))
                return
        else:
            sources = DataSource.objects.filter(is_active=True)
        
        for source in sources:
            self.stdout.write(f"\n🌾 Moissonnage de {source.name}...")
            start_time = timezone.now()
            
            # Créer un log
            log = HarvestingLog.objects.create(
                source=source,
                status='SUCCESS',
                started_at=start_time
            )
            
            try:
                # Initialiser le harvester
                harvester = CKANHarvester(source.name)
                
                # Récupérer les datasets (limité pour les tests)
                self.stdout.write(f"   📡 Connexion à l'API...")
                raw_datasets = harvester.harvest_all(keywords=keywords, max_results=limit)
                
                if not raw_datasets:
                    self.stdout.write(self.style.WARNING(
                        f"   ⚠️  Aucun dataset trouvé"
                    ))
                    log.status = 'PARTIAL'
                    log.errors = "Aucun dataset trouvé"
                    log.completed_at = timezone.now()
                    log.duration_seconds = (timezone.now()- start_time).total_seconds()
                    log.save()
                    continue
                
                self.stdout.write(f"   ✅ {len(raw_datasets)} datasets récupérés")
                
                datasets_created = 0
                datasets_updated = 0
                
                # Traiter chaque dataset
                for idx, raw_dataset in enumerate(raw_datasets, 1):
                    self.stdout.write(f"   📦 Traitement {idx}/{len(raw_datasets)}: {raw_dataset.get('title', 'Sans titre')[:50]}...")
                    
                    normalized = harvester.normalize_dataset(raw_dataset)
                    
                    # Créer ou mettre à jour le dataset
                    dataset, created = Dataset.objects.update_or_create(
                        external_id=normalized['external_id'],
                        defaults={
                            'source': source,
                            'name': normalized['name'],
                            'title': normalized['title'],
                            'description': normalized['description'],
                            'author': normalized['author'],
                            'author_email': normalized['author_email'],
                            'maintainer': normalized['maintainer'],
                            'maintainer_email': normalized['maintainer_email'],
                            'url': normalized['url'],
                            'license_url': normalized['license_url'],
                            'organization': normalized['organization'],
                            'tags': normalized['tags'],
                            'groups': normalized['groups'],
                            'metadata_created': normalized['metadata_created'],
                            'metadata_modified': normalized['metadata_modified'],
                            'num_resources': normalized['num_resources'],
                            'num_tags': normalized['num_tags'],
                            'extra_data': normalized['extra_data'],
                        }
                    )
                    
                    if created:
                        datasets_created += 1
                    else:
                        datasets_updated += 1
                    
                    # Créer les ressources
                    for res_data in normalized['resources']:
                        Resource.objects.update_or_create(
                            external_id=res_data['external_id'],
                            defaults={
                                'dataset': dataset,
                                'name': res_data['name'],
                                'description': res_data['description'],
                                'format': res_data['format'],
                                'mimetype': res_data['mimetype'],
                                'resource_type': res_data['resource_type'],
                                'url': res_data['url'],
                                'size': res_data['size'],
                                'created': res_data['created'],
                                'last_modified': res_data['last_modified'],
                                'extra_data': res_data['extra_data'],
                            }
                        )
                
                # Mettre à jour le log
                end_time = timezone.now()
                duration = (end_time - start_time).total_seconds()
                
                log.status = 'SUCCESS'
                log.datasets_harvested = len(raw_datasets)
                log.datasets_created = datasets_created
                log.datasets_updated = datasets_updated
                log.completed_at = end_time
                log.duration_seconds = duration
                log.save()
                
                # Mettre à jour la source
                source.last_harvest = timezone.now()
                source.save()
                
                self.stdout.write(self.style.SUCCESS(
                    f"\n✅ {source.name} terminé: {datasets_created} créés, {datasets_updated} mis à jour en {duration:.2f}s"
                ))
                
            except Exception as e:
                end_time = timezone.now()
                duration = (end_time - start_time).total_seconds()
                
                log.status = 'FAILED'
                log.errors = str(e)
                log.completed_at = end_time
                log.duration_seconds = duration
                log.save()
                
                self.stdout.write(self.style.ERROR(
                    f"\n❌ Erreur lors du moissonnage de {source.name}: {str(e)}"
                ))