"""
Récupération et le stockage des métadonnées des catalogues 
"""
from django.db import models
from django.utils import timezone


class DataSource(models.Model):
    SOURCE_CHOICES = [
        ('OPENGOUV', 'OpenGouv'),
        ('CANWIN', 'CanWin'),
        ('DONNEES_QC', 'Données Québec'),
        ('BOREALIS', 'Borealis'),
    ]
    
    name = models.CharField(max_length=100, choices=SOURCE_CHOICES, unique=True)
    api_url = models.URLField(max_length=500)
    is_active = models.BooleanField(default=True)
    last_harvest = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        verbose_name = "Source de données"
        verbose_name_plural = "Sources de données"
    
    def __str__(self):
        return self.get_name_display()


class HarvestingFilter(models.Model):
    """Filtres de moissonnage pour chaque source"""
    source = models.ForeignKey(DataSource, on_delete=models.CASCADE, related_name='filters')
    keyword = models.CharField(max_length=200)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        verbose_name = "Filtre de moissonnage"
        verbose_name_plural = "Filtres de moissonnage"
    
    def __str__(self):
        return f"{self.source.name} - {self.keyword}"


class Dataset(models.Model):
    """Jeu de données moissonné"""
    source = models.ForeignKey(DataSource, on_delete=models.CASCADE, related_name='datasets')

    external_id = models.CharField(max_length=500, unique=True)
    name = models.CharField(max_length=500)
    title = models.CharField(max_length=1000)
    
    description = models.TextField(blank=True, null=True)
    notes = models.TextField(blank=True, null=True)
    author = models.CharField(max_length=500, blank=True, null=True)
    author_email = models.EmailField(blank=True, null=True)
    maintainer = models.CharField(max_length=500, blank=True, null=True)
    maintainer_email = models.EmailField(blank=True, null=True)
    
    url = url = models.TextField(blank=True, null=True)
    license_url = models.URLField(max_length=2048, blank=True, null=True)

    organization = models.CharField(max_length=500, blank=True, null=True)
    tags = models.JSONField(default=list, blank=True)
    groups = models.JSONField(default=list, blank=True)
    
    metadata_created = models.DateTimeField(blank=True, null=True)
    metadata_modified = models.DateTimeField(blank=True, null=True)
    
    num_resources = models.IntegerField(default=0)
    num_tags = models.IntegerField(default=0)
    
    extra_data = models.JSONField(default=dict, blank=True)
    
    harvested_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    is_active = models.BooleanField(default=True)
    
    class Meta:
        verbose_name = "Jeu de données"
        verbose_name_plural = "Jeux de données"
        ordering = ['-harvested_at']
        indexes = [
            models.Index(fields=['source', 'external_id']),
            models.Index(fields=['name']),
            models.Index(fields=['-harvested_at']),
        ]
    
    def __str__(self):
        return self.title or self.name


class Resource(models.Model):
    """Ressource associée à un jeu de données"""
    dataset = models.ForeignKey(Dataset, on_delete=models.CASCADE, related_name='resources')

    external_id = models.CharField(max_length=500)
    name = models.CharField(max_length=500)
    description = models.TextField(blank=True, null=True)
    
    format = models.CharField(max_length=100, blank=True, null=True)
    mimetype = models.CharField(max_length=200, blank=True, null=True)
    resource_type = models.CharField(max_length=100, blank=True, null=True)
    url = models.TextField(blank=True, null=True)
    
    size = models.BigIntegerField(blank=True, null=True)
    created = models.DateTimeField(blank=True, null=True)
    last_modified = models.DateTimeField(blank=True, null=True)

    extra_data = models.JSONField(default=dict, blank=True)
    
    harvested_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        verbose_name = "Ressource"
        verbose_name_plural = "Ressources"
    
    def __str__(self):
        return f"{self.name} ({self.format})"


class HarvestingLog(models.Model):
    """Journal des moissonnages"""
    STATUS_CHOICES = [
        ('SUCCESS', 'Succès'),
        ('PARTIAL', 'Partiel'),
        ('FAILED', 'Échec'),
    ]
    
    source = models.ForeignKey(DataSource, on_delete=models.CASCADE, related_name='logs')
    status = models.CharField(max_length=20, choices=STATUS_CHOICES)
    datasets_harvested = models.IntegerField(default=0)
    datasets_updated = models.IntegerField(default=0)
    datasets_created = models.IntegerField(default=0)
    errors = models.TextField(blank=True, null=True)
    started_at = models.DateTimeField(auto_now_add=True)
    completed_at = models.DateTimeField(blank=True, null=True)
    duration_seconds = models.FloatField(blank=True, null=True)
    
    class Meta:
        verbose_name = "Journal de moissonnage"
        verbose_name_plural = "Journaux de moissonnage"
        ordering = ['-started_at']
    
    def __str__(self):
        return f"{self.source.name} - {self.started_at.strftime('%Y-%m-%d %H:%M')}"
