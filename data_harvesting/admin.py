from django.contrib import admin
from .models import DataSource, Dataset, Resource, HarvestingFilter, HarvestingLog


@admin.register(DataSource)
class DataSourceAdmin(admin.ModelAdmin):
    list_display = ['name', 'is_active', 'last_harvest', 'created_at']
    list_filter = ['is_active', 'name']
    search_fields = ['name', 'api_url']


@admin.register(Dataset)
class DatasetAdmin(admin.ModelAdmin):
    list_display = ['title', 'source', 'organization', 'num_resources', 'harvested_at']
    list_filter = ['source', 'is_active', 'harvested_at']
    search_fields = ['title', 'name', 'description', 'organization']
    readonly_fields = ['external_id', 'harvested_at', 'updated_at']


@admin.register(Resource)
class ResourceAdmin(admin.ModelAdmin):
    list_display = ['name', 'format', 'dataset', 'harvested_at']
    list_filter = ['format', 'mimetype']
    search_fields = ['name', 'description']


@admin.register(HarvestingFilter)
class HarvestingFilterAdmin(admin.ModelAdmin):
    list_display = ['keyword', 'source', 'is_active', 'created_at']
    list_filter = ['source', 'is_active']
    search_fields = ['keyword']


@admin.register(HarvestingLog)
class HarvestingLogAdmin(admin.ModelAdmin):
    list_display = ['source', 'status', 'datasets_harvested', 'started_at', 'duration_seconds']
    list_filter = ['status', 'source', 'started_at']
    readonly_fields = ['started_at', 'completed_at', 'duration_seconds']