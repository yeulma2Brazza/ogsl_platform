"""
Serializers pour l'API REST
"""
from rest_framework import serializers
from data_harvesting.models import DataSource, Dataset, Resource, HarvestingLog
from django.contrib.auth.models import User
from rest_framework import serializers

class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ['id', 'username', 'email', 'first_name', 'last_name', 
                 'is_staff', 'is_superuser', 'date_joined', 'last_login']
        read_only_fields = ['id', 'username', 'is_staff', 'is_superuser', 
                          'date_joined', 'last_login']

class DataSourceSerializer(serializers.ModelSerializer):
    """Serializer pour les sources de données"""
    
    class Meta:
        model = DataSource
        fields = ['id', 'name', 'api_url', 'is_active', 'last_harvest', 
                 'created_at', 'updated_at']
        read_only_fields = ['created_at', 'updated_at', 'last_harvest']


class ResourceSerializer(serializers.ModelSerializer):
    """Serializer pour les ressources"""
    
    class Meta:
        model = Resource
        fields = ['id', 'external_id', 'name', 'description', 'format', 
                 'mimetype', 'resource_type', 'url', 'size', 'created', 
                 'last_modified', 'extra_data', 'harvested_at']
        read_only_fields = ['harvested_at']


class DatasetListSerializer(serializers.ModelSerializer):
    """Serializer pour la liste des datasets (version allégée)"""
    source_name = serializers.CharField(source='source.name', read_only=True)
    num_resources_count = serializers.IntegerField(source='resources.count', read_only=True)
    
    class Meta:
        model = Dataset
        fields = ['id', 'external_id', 'name', 'title', 'source_name', 
                 'organization', 'num_resources_count', 'num_tags', 
                 'harvested_at', 'updated_at']


class DatasetDetailSerializer(serializers.ModelSerializer):
    """Serializer détaillé pour un dataset"""
    source = DataSourceSerializer(read_only=True)
    resources = ResourceSerializer(many=True, read_only=True)
    
    class Meta:
        model = Dataset
        fields = ['id', 'external_id', 'name', 'title', 'description', 
                 'notes', 'author', 'author_email', 'maintainer', 
                 'maintainer_email', 'url', 'license_url', 'organization', 
                 'tags', 'groups', 'metadata_created', 'metadata_modified', 
                 'num_resources', 'num_tags', 'extra_data', 'source', 
                 'resources', 'harvested_at', 'updated_at', 'is_active']
        read_only_fields = ['harvested_at', 'updated_at']


class HarvestingLogSerializer(serializers.ModelSerializer):
    """Serializer pour les logs de moissonnage"""
    source_name = serializers.CharField(source='source.name', read_only=True)
    
    class Meta:
        model = HarvestingLog
        fields = ['id', 'source', 'source_name', 'status', 
                 'datasets_harvested', 'datasets_updated', 'datasets_created', 
                 'errors', 'started_at', 'completed_at', 'duration_seconds']
        read_only_fields = ['started_at', 'completed_at', 'duration_seconds']


class StatisticsSerializer(serializers.Serializer):
    """Serializer pour les statistiques"""
    total_datasets = serializers.IntegerField()
    total_resources = serializers.IntegerField()
    datasets_by_source = serializers.DictField()
    datasets_by_organization = serializers.DictField()
    top_tags = serializers.ListField()
    recent_harvests = serializers.IntegerField()
