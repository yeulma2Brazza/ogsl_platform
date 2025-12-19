import graphene
from graphene_django import DjangoObjectType
from graphene import relay

from data_harvesting.models import DataSource, Dataset, Resource, HarvestingLog


class DataSourceType(DjangoObjectType):
    
    class Meta:
        model = DataSource
        fields = ['id', 'name', 'api_url', 'is_active', 'last_harvest', 
                 'created_at', 'updated_at']


class ResourceType(DjangoObjectType):
       
    class Meta:
        model = Resource
        fields = ['id', 'external_id', 'name', 'description', 'format', 
                 'mimetype', 'resource_type', 'url', 'size', 'created', 
                 'last_modified', 'harvested_at', 'dataset']


class DatasetType(DjangoObjectType):
    
    resources = graphene.List(ResourceType)
    
    class Meta:
        model = Dataset
        fields = ['id', 'external_id', 'name', 'title', 'description', 
                 'notes', 'author', 'author_email', 'maintainer', 
                 'maintainer_email', 'url', 'license_url', 'organization', 
                 'tags', 'groups', 'metadata_created', 'metadata_modified', 
                 'num_resources', 'num_tags', 'source', 'harvested_at', 
                 'updated_at', 'is_active']
    
    def resolve_resources(self, info):
        return self.resources.all()


class HarvestingLogType(DjangoObjectType):
    class Meta:
        model = HarvestingLog
        fields = ['id', 'source', 'status', 'datasets_harvested', 
                 'datasets_updated', 'datasets_created', 'errors', 
                 'started_at', 'completed_at', 'duration_seconds']


class StatisticsType(graphene.ObjectType):
    total_datasets = graphene.Int()
    total_resources = graphene.Int()
    datasets_by_source = graphene.JSONString()
    datasets_by_organization = graphene.JSONString()
    top_tags = graphene.List(graphene.JSONString)


class Query(graphene.ObjectType):
    # Queries simples
    all_data_sources = graphene.List(DataSourceType)
    all_datasets = graphene.List(
        DatasetType,
        first=graphene.Int(default_value=20),
        offset=graphene.Int(default_value=0)
    )
    all_resources = graphene.List(ResourceType)
    all_harvesting_logs = graphene.List(HarvestingLogType)
    
    data_source = graphene.Field(DataSourceType, id=graphene.Int())
    dataset = graphene.Field(DatasetType, id=graphene.Int())
    resource = graphene.Field(ResourceType, id=graphene.Int())
    
    # Recherche
    search_datasets = graphene.List(
        DatasetType,
        query=graphene.String(required=True),
        limit=graphene.Int(default_value=20)
    )
    
    datasets_by_source = graphene.List(
        DatasetType,
        source_name=graphene.String(required=True)
    )
    
    datasets_by_tag = graphene.List(
        DatasetType,
        tag=graphene.String(required=True)
    )
    
    # Statistiques
    statistics = graphene.Field(StatisticsType)
    
    # Résolveurs
    def resolve_all_data_sources(self, info):
        return DataSource.objects.all()
    
    def resolve_all_datasets(self, info, first=20, offset=0):
        return Dataset.objects.select_related('source').prefetch_related('resources')[offset:offset+first]
    
    def resolve_all_resources(self, info):
        return Resource.objects.select_related('dataset').all()[:100]
    
    def resolve_all_harvesting_logs(self, info):
        return HarvestingLog.objects.select_related('source').all()[:50]
    
    def resolve_data_source(self, info, id):
        try:
            return DataSource.objects.get(pk=id)
        except DataSource.DoesNotExist:
            return None
    
    def resolve_dataset(self, info, id):
        try:
            return Dataset.objects.select_related('source').prefetch_related('resources').get(pk=id)
        except Dataset.DoesNotExist:
            return None
    
    def resolve_resource(self, info, id):
        try:
            return Resource.objects.select_related('dataset').get(pk=id)
        except Resource.DoesNotExist:
            return None
    
    def resolve_search_datasets(self, info, query, limit=20):
        from django.db.models import Q
        
        return Dataset.objects.filter(
            Q(title__icontains=query) | 
            Q(description__icontains=query) |
            Q(name__icontains=query)
        ).select_related('source').prefetch_related('resources')[:limit]
    
    def resolve_datasets_by_source(self, info, source_name):
        return Dataset.objects.filter(
            source__name=source_name
        ).select_related('source').prefetch_related('resources')
    
    def resolve_datasets_by_tag(self, info, tag):
        return Dataset.objects.filter(
            tags__contains=[tag]
        ).select_related('source').prefetch_related('resources')
    
    def resolve_statistics(self, info):
        from django.db.models import Count
        from collections import Counter
        
        # Statistiques de base
        total_datasets = Dataset.objects.filter(is_active=True).count()
        total_resources = Resource.objects.count()
        
        # Datasets par source
        datasets_by_source = dict(
            Dataset.objects.filter(is_active=True)
            .values('source__name')
            .annotate(count=Count('id'))
            .values_list('source__name', 'count')
        )
        
        # Datasets par organisation (top 10)
        datasets_by_org = dict(
            Dataset.objects.filter(is_active=True, organization__isnull=False)
            .exclude(organization='')
            .values('organization')
            .annotate(count=Count('id'))
            .order_by('-count')[:10]
            .values_list('organization', 'count')
        )
        
        all_tags = []
        for dataset in Dataset.objects.filter(is_active=True):
            all_tags.extend(dataset.tags)
        
        top_tags = [
            {'tag': tag, 'count': count} 
            for tag, count in Counter(all_tags).most_common(10)
        ]
        
        return StatisticsType(
            total_datasets=total_datasets,
            total_resources=total_resources,
            datasets_by_source=datasets_by_source,
            datasets_by_organization=datasets_by_org,
            top_tags=top_tags
        )


# Schéma principal 
schema = graphene.Schema(query=Query)