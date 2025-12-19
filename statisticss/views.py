from django.shortcuts import render
from django.contrib.auth.decorators import login_required
from data_harvesting.models import DataSource, Dataset, Resource, HarvestingLog
from django.db.models import Count
from collections import Counter
from datetime import datetime, timedelta
import json

@login_required
def statistics_dashboard(request):
    """Dashboard de statistiques avec graphiques"""
    
    # Statistiques de base
    total_datasets = Dataset.objects.filter(is_active=True).count()
    total_resources = Resource.objects.count()
    total_sources = DataSource.objects.filter(is_active=True).count()
    
    # Datasets par source (pour Chart.js)
    datasets_by_source_data = dict(
        Dataset.objects.filter(is_active=True)
        .values('source__name')
        .annotate(count=Count('id'))
        .values_list('source__name', 'count')
    )
    
    # Convertir en listes pour Chart.js
    source_labels = list(datasets_by_source_data.keys())
    source_values = list(datasets_by_source_data.values())
    
    # Datasets par organisation (top 10)
    datasets_by_org_query = Dataset.objects.filter(
        is_active=True, 
        organization__isnull=False
    ).exclude(organization='').values('organization').annotate(
        count=Count('id')
    ).order_by('-count')[:10]
    
    # Convertir en listes pour Chart.js
    org_labels = [item['organization'] for item in datasets_by_org_query]
    org_values = [item['count'] for item in datasets_by_org_query]
    
    # Top tags
    all_tags = []
    for dataset in Dataset.objects.filter(is_active=True):
        if dataset.tags:
            all_tags.extend(dataset.tags)
    
    top_tags = Counter(all_tags).most_common(15)
    
    # Moissonnages récents
    recent_logs = HarvestingLog.objects.select_related('source').order_by('-started_at')[:10]
    
    # Logs par statut
    logs_by_status = dict(
        HarvestingLog.objects.values('status')
        .annotate(count=Count('id'))
        .values_list('status', 'count')
    )
    
    context = {
        'total_datasets': total_datasets,
        'total_resources': total_resources,
        'total_sources': total_sources,
        
        # Données pour Chart.js (en JSON)
        'source_labels': json.dumps(source_labels),
        'source_values': json.dumps(source_values),
        'org_labels': json.dumps(org_labels),
        'org_values': json.dumps(org_values),
        
        # Autres données
        'top_tags': top_tags,
        'recent_logs': recent_logs,
        'logs_by_status': logs_by_status,
    }
    
    return render(request, 'statisticss/dashboard.html', context)