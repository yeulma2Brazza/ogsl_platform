import os
import sys
import django

# Configure Django
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'ogsl_platform.settings')
django.setup()

from data_harvesting.harvester import harvest_source_with_resources, save_datasets_with_resources
from data_harvesting.models import Dataset, Resource, DataSource
import time

def harvest_all_with_resources():
    """Moissonne toutes les sources avec leurs ressources"""
    
    sources = [
        {'name': 'OPENGOUV', 'max': 200},
        {'name': 'CANWIN', 'max': 150},
        {'name': 'DONNEES_QC', 'max': 150}
    ]
    
    print("🚀 MOISSONNAGE AVEC RESSOURCES")
    print("=" * 60)
    
    total_datasets = 0
    total_resources = 0
    
    for config in sources:
        print(f"\n🌐 Source: {config['name']}")
        print("-" * 40)
        
        # Récupère les données avec ressources
        result = harvest_source_with_resources(
            config['name'],
            max_datasets=config['max']
        )
        
        if result['success']:
            print(f"📥 Données récupérées: {result['datasets_count']} datasets, {result['resources_count']} ressources")
            
            # Sauvegarde dans la base
            print("💾 Sauvegarde dans la base de données...")
            save_result = save_datasets_with_resources(config['name'], result)
            
            if save_result:
                total_datasets += save_result['datasets_saved']
                total_resources += save_result['resources_saved']
        
        # Pause pour ne pas surcharger les APIs
        time.sleep(5)
    
    # Affichage des statistiques finales
    print("\n" + "=" * 60)
    print("📊 STATISTIQUES FINALES")
    print("=" * 60)
    
    print(f"\n📁 DATASETS:")
    for source in DataSource.objects.all():
        count = Dataset.objects.filter(source=source).count()
        print(f"  • {source.name}: {count}")
    
    print(f"\n📄 RESSOURCES:")
    for source in DataSource.objects.all():
        count = Resource.objects.filter(dataset__source=source).count()
        print(f"  • {source.name}: {count}")
    
    total_d = Dataset.objects.count()
    total_r = Resource.objects.count()
    
    print(f"\n🎉 TOTAUX:")
    print(f"  • Datasets: {total_d}")
    print(f"  • Ressources: {total_r}")
    print(f"  • Ratio ressources/dataset: {total_r/total_d:.1f}" if total_d > 0 else "")
    
    return total_datasets, total_resources

if __name__ == '__main__':
    harvest_all_with_resources()