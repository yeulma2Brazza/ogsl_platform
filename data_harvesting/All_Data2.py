# Importe les modèles et le harvester
from data_harvesting.harvester import harvest_source
from data_harvesting.models import Dataset, DataSource
from django.utils import timezone
import time

# Fonction pour moissonner une source
def harvest_source_safe(source_name, keywords=None, max_results=300):
    """Moissonne une source avec gestion des erreurs"""
    print(f"\n🌐 Début: {source_name}...")
    
    try:
        result = harvest_source(source_name, keywords=keywords, max_results=max_results)
        
        if result['success']:
            # Met à jour le timestamp
            source = DataSource.objects.get(name=source_name)
            source.last_harvest = timezone.now()
            source.save()
            
            print(f"✅ {source_name}: {result['datasets_count']} datasets")
            return True
        else:
            print(f"❌ {source_name}: {result.get('error', 'Erreur')}")
            return False
            
    except Exception as e:
        print(f"⚠️  {source_name}: Exception - {str(e)}")
        return False

# Moissonne CANWIN
print("=" * 50)
print("🚀 MOISSONNAGE CANWIN")
print("=" * 50)
harvest_source_safe(
    'CANWIN',
    keywords=['climate', 'water', 'environment', 'agriculture', 'data'],
    max_results=350
)

# Pause de 3 secondes
time.sleep(3)

# Moissonne DONNEES_QC
print("\n" + "=" * 50)
print("🚀 MOISSONNAGE DONNEES_QC")
print("=" * 50)
harvest_source_safe(
    'DONNEES_QC',
    keywords=['environnement', 'santé', 'éducation', 'transport', 'données'],
    max_results=450
)

# Pause de 3 secondes
time.sleep(3)

# (Optionnel) Met à jour OPENGOUV aussi
print("\n" + "=" * 50)
print("🚀 MOISSONNAGE OPENGOUV (mise à jour)")
print("=" * 50)
harvest_source_safe(
    'OPENGOUV',
    keywords=['environment', 'climate', 'health', 'open data'],
    max_results=200
)

# Affichage des statistiques finales
print("\n" + "=" * 50)
print("📊 STATISTIQUES FINALES")
print("=" * 50)

for source in DataSource.objects.all():
    count = Dataset.objects.filter(source=source).count()
    print(f"📁 {source.name}: {count} datasets")

total = Dataset.objects.count()
print(f"\n🎉 TOTAL: {total} datasets dans la base")