#!/usr/bin/env python
"""
Script final pour peupler la base de données OGSL Platform
"""
import os
import sys
import django
import json

# Configure Django
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'ogsl_platform.settings')
sys.path.append('.')

django.setup()

from data_harvesting.harvester import harvest_source
from data_harvesting.models import DataSource, Dataset, Resource
from django.utils import timezone

def main():
    print("=" * 60)
    print("🌱 PEUPLEMENT DE LA BASE DE DONNÉES OGSL PLATFORM")
    print("=" * 60)
    
    # Configuration des sources
    sources_config = [
        {
            'name': 'OPENGOUV',
            'api_url': 'https://open.canada.ca/data/api/3/action/',
            'description': 'Données ouvertes du gouvernement du Canada',
            'keywords': ['water', 'environment', 'climate', 'energy'],
            'limit': 50  # Nombre max de datasets à sauvegarder
        },
        {
            'name': 'DONNEES_QC',
            'api_url': 'https://www.donneesquebec.ca/recherche/api/3/action/',
            'description': 'Données ouvertes du Québec',
            'keywords': ['environnement', 'eau', 'climat'],
            'limit': 30
        },
        {
            'name': 'BOREALIS',
            'api_url': 'https://borealisdata.ca/api/3/action/',
            'description': 'Plateforme de données de recherche',
            'keywords': ['research', 'data', 'science'],
            'limit': 20
        }
    ]
    
    total_datasets_before = Dataset.objects.count()
    total_resources_before = Resource.objects.count()
    
    for config in sources_config:
        print(f"\n📡 {'='*50}")
        print(f"Traitement de: {config['name']}")
        print(f"Mots-clés: {', '.join(config['keywords'])}")
        
        # 1. Créer ou récupérer la source
        source, created = DataSource.objects.get_or_create(
            name=config['name'],
            defaults={
                'api_url': config['api_url'],
                'description': config['description'],
                'is_active': True
            }
        )
        
        print(f"Source: {source.name} ({'créée' if created else 'existante'})")
        
        # 2. Moissonner
        print("Moissonnage en cours...")
        result = harvest_source(config['name'], keywords=config['keywords'])
        
        if not result['success']:
            print(f"❌ Erreur: {result['error']}")
            continue
        
        print(f"✓ {result['datasets_count']} datasets récupérés")
        
        # 3. Sauvegarder dans la base
        print(f"Sauvegarde des datasets (limite: {config['limit']})...")
        
        saved_datasets = 0
        saved_resources = 0
        
        for dataset_data in result['datasets'][:config['limit']]:
            # Vérifier si le dataset existe déjà
            if Dataset.objects.filter(external_id=dataset_data['external_id'], source=source).exists():
                continue  # Passer au suivant
            
            # Créer le dataset
            dataset = Dataset.objects.create(
                external_id=dataset_data['external_id'],
                name=dataset_data.get('name', ''),
                title=dataset_data['title'],
                description=dataset_data['description'],
                author=dataset_data.get('author', ''),
                author_email=dataset_data.get('author_email', ''),
                url=dataset_data.get('url', ''),
                license_url=dataset_data.get('license_url', ''),
                organization=dataset_data.get('organization', ''),
                tags=json.dumps(dataset_data.get('tags', [])),
                metadata_created=dataset_data.get('metadata_created'),
                metadata_modified=dataset_data.get('metadata_modified'),
                num_resources=dataset_data.get('num_resources', 0),
                num_tags=dataset_data.get('num_tags', 0),
                extra_data=dataset_data.get('extra_data', {}),
                source=source
            )
            saved_datasets += 1
            
            # Créer les ressources associées
            for resource_data in dataset_data.get('resources', [])[:5]:  # Max 5 ressources par dataset
                Resource.objects.create(
                    external_id=resource_data['external_id'],
                    name=resource_data['name'],
                    description=resource_data['description'],
                    format=resource_data['format'],
                    url=resource_data['url'],
                    size=resource_data.get('size'),
                    dataset=dataset,
                    extra_data=resource_data.get('extra_data', {})
                )
                saved_resources += 1
            
            # Afficher la progression
            if saved_datasets % 10 == 0:
                print(f"  → {saved_datasets} datasets sauvegardés...")
        
        # 4. Mettre à jour la source
        source.last_harvest = timezone.now()
        source.save()
        
        print(f"✅ {saved_datasets} nouveaux datasets sauvegardés")
        print(f"✅ {saved_resources} nouvelles ressources sauvegardées")
    
    # Statistiques finales
    print(f"\n{'='*60}")
    print("📊 STATISTIQUES FINALES")
    print(f"{'='*60}")
    
    total_datasets_after = Dataset.objects.count()
    total_resources_after = Resource.objects.count()
    
    print(f"Sources de données: {DataSource.objects.count()}")
    print(f"Datasets total: {total_datasets_after} (+{total_datasets_after - total_datasets_before})")
    print(f"Ressources total: {total_resources_after} (+{total_resources_after - total_resources_before})")
    
    # Afficher par source
    print(f"\n📈 Répartition par source:")
    for source in DataSource.objects.all():
        count = Dataset.objects.filter(source=source).count()
        print(f"  • {source.name}: {count} datasets")
    
    # Afficher quelques exemples
    print(f"\n🎯 Exemples de datasets:")
    for dataset in Dataset.objects.order_by('-id')[:3]:
        print(f"  • [{dataset.source.name}] {dataset.title[:70]}...")
    
    print(f"\n✅ Peuplement terminé avec succès!")
    print(f"🌐 Accédez à l'admin: http://localhost:8000/admin/")
    print(f"🌐 Accédez à l'API: http://localhost:8000/api/v1/datasets/")

if __name__ == '__main__':
    main()