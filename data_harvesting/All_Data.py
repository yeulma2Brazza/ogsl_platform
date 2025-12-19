import requests
import json
from datetime import datetime
from data_harvesting.models import DataSource, Dataset, Resource
from django.utils import timezone

def fetch_large_dataset(source_name, query="*:*", rows=1000):
    """Récupère un grand nombre de datasets d'une source CKAN"""
    
    endpoints = {
        'OPENGOUV': 'https://open.canada.ca/data/api/3/action/',
        'CANWIN': 'https://canwin-datahub.ad.umanitoba.ca/data/api/3/action/',
        'DONNEES_QC': 'https://www.donneesquebec.ca/recherche/api/3/action/',
        'BOREALIS': 'https://borealisdata.ca/api/3/action/',
    }
    
    api_url = endpoints.get(source_name)
    if not api_url:
        print(f"Source inconnue: {source_name}")
        return
    
    # Récupère la source depuis la base de données
    source, created = DataSource.objects.get_or_create(
        name=source_name,
        defaults={'api_url': api_url, 'is_active': True}
    )
    
    all_datasets = []
    start = 0
    
    while True:
        params = {
            'q': query,
            'rows': 100,  # 100 par page (maximum recommandé)
            'start': start,
            'sort': 'metadata_modified desc',
        }
        
        try:
            response = requests.get(
                f"{api_url}package_search",
                params=params,
                headers={'User-Agent': 'OGSL-Harvester/1.0'},
                timeout=30
            )
            response.raise_for_status()
            data = response.json()
            
            if not data.get('success'):
                print(f"Erreur API: {data.get('error')}")
                break
            
            results = data.get('result', {}).get('results', [])
            if not results:
                print("Aucun résultat supplémentaire")
                break
            
            all_datasets.extend(results)
            print(f"Page {start//100 + 1}: {len(results)} datasets (Total: {len(all_datasets)})")
            
            start += 100
            if start >= rows:
                print(f"Limite de {rows} datasets atteinte")
                break
                
        except Exception as e:
            print(f"Erreur: {str(e)}")
            break
    
    # Sauvegarde les datasets
    saved_count = 0
    for dataset_data in all_datasets:
        try:
            # Vérifie si le dataset existe déjà
            existing = Dataset.objects.filter(
                external_id=dataset_data.get('id'),
                source=source
            ).first()
            
            if existing:
                # Mise à jour
                existing.title = dataset_data.get('title', existing.title)
                existing.description = dataset_data.get('notes', existing.description)
                existing.organization = dataset_data.get('organization', {}).get('title')
                existing.num_resources = dataset_data.get('num_resources', 0)
                existing.tags = [tag.get('name') for tag in dataset_data.get('tags', [])]
                existing.updated_at = timezone.now()
                existing.save()
                continue
            
            # Création d'un nouveau dataset
            dataset = Dataset(
                source=source,
                external_id=dataset_data.get('id'),
                name=dataset_data.get('name'),
                title=dataset_data.get('title', dataset_data.get('name')),
                description=dataset_data.get('notes', ''),
                author=dataset_data.get('author'),
                author_email=dataset_data.get('author_email'),
                maintainer=dataset_data.get('maintainer'),
                maintainer_email=dataset_data.get('maintainer_email'),
                url=dataset_data.get('url'),
                license_url=dataset_data.get('license_url'),
                organization=dataset_data.get('organization', {}).get('title'),
                tags=[tag.get('name') for tag in dataset_data.get('tags', [])],
                groups=[group.get('name') for group in dataset_data.get('groups', [])],
                metadata_created=dataset_data.get('metadata_created'),
                metadata_modified=dataset_data.get('metadata_modified'),
                num_resources=dataset_data.get('num_resources', 0),
                num_tags=len(dataset_data.get('tags', [])),
                is_active=True
            )
            dataset.save()
            saved_count += 1
            
        except Exception as e:
            print(f"Erreur sauvegarde dataset: {str(e)}")
            continue
    
    # Met à jour le timestamp de la source
    source.last_harvest = timezone.now()
    source.save()
    
    print(f"\n✅ {saved_count} nouveaux datasets sauvegardés de {source_name}")
    print(f"📊 Total datasets pour {source_name}: {Dataset.objects.filter(source=source).count()}")
    
    return saved_count

# Exécution
print("Début du moissonnage massif...")
count_opengouv = fetch_large_dataset('OPENGOUV', rows=500)
count_donneesqc = fetch_large_dataset('DONNEES_QC', rows=300)
count_canwin = fetch_large_dataset('CANWIN', rows=200)
count_borealis = fetch_large_dataset('BOREALIS', rows=200)

total = count_opengouv + count_donneesqc + count_canwin + count_borealis
print(f"\n🎉 Total général: {total} nouveaux datasets ajoutés!")
print(f"📈 Total base de données: {Dataset.objects.count()} datasets")