from rest_framework import viewsets, status, filters
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated, IsAdminUser, AllowAny
from django_filters.rest_framework import DjangoFilterBackend
from django.db.models import Count, Q
from datetime import datetime, timedelta

from data_harvesting.models import DataSource, Dataset, Resource, HarvestingLog
from .serializers import (
    DataSourceSerializer, 
    DatasetListSerializer, 
    DatasetDetailSerializer,
    ResourceSerializer,
    HarvestingLogSerializer,
    StatisticsSerializer,
    UserSerializer
)

from .permissions import IsAdminOrReadOnly, IsAuthenticatedForWrite
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from django.contrib.auth.models import User

@api_view(['GET', 'PATCH']) 
@permission_classes([IsAuthenticated])
def current_user(request):
    """
    Retourne les informations de l'utilisateur connecté
    """
    if request.method == 'PATCH':
        # Logique de mise à jour
        serializer = UserSerializer(request.user, data=request.data, partial=True)
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data)
        return Response(serializer.errors, status=400)
        
    user = request.user
    return Response({
        'id': user.id,
        'username': user.username,
        'email': user.email,
        'first_name': user.first_name,
        'last_name': user.last_name,
        'is_staff': user.is_staff,
        'is_superuser': user.is_superuser,
        'date_joined': user.date_joined,
        'last_login': user.last_login,
    })
    
class DataSourceViewSet(viewsets.ModelViewSet):
    """
    API pour gérer les sources de données
    
  
    """
    queryset = DataSource.objects.all()
    serializer_class = DataSourceSerializer
    permission_classes = [IsAdminOrReadOnly]
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ['name']
    ordering_fields = ['name', 'last_harvest']
    ordering = ['name']


class DatasetViewSet(viewsets.ReadOnlyModelViewSet):
    """
    API pour consulter les datasets
    """
    queryset = Dataset.objects.select_related('source').prefetch_related('resources')
    permission_classes = [AllowAny] 
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ['source', 'organization', 'is_active']
    search_fields = ['title', 'name', 'description', 'author', 'organization']
    ordering_fields = ['title', 'harvested_at', 'metadata_modified', 'num_resources']
    ordering = ['-harvested_at']
    
    def get_serializer_class(self):
    
        if self.action == 'list':
            return DatasetListSerializer
        return DatasetDetailSerializer
    
    @action(detail=False, methods=['get'])
    def search(self, request):
        """
        Recherche avancée de datasets
        """
        queryset = self.get_queryset()
        
        # Recherche par terme
        q = request.query_params.get('q', None)
        if q:
            queryset = queryset.filter(
                Q(title__icontains=q) | 
                Q(description__icontains=q) |
                Q(name__icontains=q)
            )
        
        # Filtre par tags
        tags = request.query_params.get('tags', None)
        if tags:
            tag_list = [t.strip() for t in tags.split(',')]
            for tag in tag_list:
                queryset = queryset.filter(tags__contains=[tag])
        
        # Filtre par organisation
        org = request.query_params.get('organization', None)
        if org:
            queryset = queryset.filter(organization__icontains=org)
        
        # Filtre par source
        source = request.query_params.get('source', None)
        if source:
            queryset = queryset.filter(source_id=source)
        
        page = self.paginate_queryset(queryset)
        if page is not None:
            serializer = DatasetListSerializer(page, many=True)
            return self.get_paginated_response(serializer.data)
        
        serializer = DatasetListSerializer(queryset, many=True)
        return Response(serializer.data)
    
    @action(detail=False, methods=['get'])
    def by_source(self, request):
        """Liste les datasets par source"""
        source_id = request.query_params.get('source_id')
        if not source_id:
            return Response(
                {'error': 'source_id parameter is required'}, 
                status=status.HTTP_400_BAD_REQUEST
            )
        
        queryset = self.get_queryset().filter(source_id=source_id)
        page = self.paginate_queryset(queryset)
        
        if page is not None:
            serializer = DatasetListSerializer(page, many=True)
            return self.get_paginated_response(serializer.data)
        
        serializer = DatasetListSerializer(queryset, many=True)
        return Response(serializer.data)
    
    @action(detail=False, methods=['get'])
    def by_tags(self, request):
        """Liste les datasets par tags"""
        tags = request.query_params.get('tags', '')
        tag_list = [t.strip() for t in tags.split(',') if t.strip()]
        
        if not tag_list:
            return Response(
                {'error': 'tags parameter is required'}, 
                status=status.HTTP_400_BAD_REQUEST
            )
        
        queryset = self.get_queryset()
        for tag in tag_list:
            queryset = queryset.filter(tags__contains=[tag])
        
        page = self.paginate_queryset(queryset)
        if page is not None:
            serializer = DatasetListSerializer(page, many=True)
            return self.get_paginated_response(serializer.data)
        
        serializer = DatasetListSerializer(queryset, many=True)
        return Response(serializer.data)


class ResourceViewSet(viewsets.ReadOnlyModelViewSet):
    """
    API pour consulter les ressources
    """
    queryset = Resource.objects.select_related('dataset')
    serializer_class = ResourceSerializer
    permission_classes = [AllowAny]  
    filter_backends = [DjangoFilterBackend, filters.SearchFilter]
    filterset_fields = ['dataset', 'format', 'mimetype']
    search_fields = ['name', 'description']


class HarvestingLogViewSet(viewsets.ReadOnlyModelViewSet):
    """
    API pour consulter les logs de moissonnage
    """
    queryset = HarvestingLog.objects.select_related('source')
    serializer_class = HarvestingLogSerializer
    permission_classes = [IsAuthenticated]
    filter_backends = [DjangoFilterBackend, filters.OrderingFilter]
    filterset_fields = ['source', 'status']
    ordering_fields = ['started_at', 'duration_seconds']
    ordering = ['-started_at']


class StatisticsViewSet(viewsets.ViewSet):
    """
    API pour obtenir les statistiques du catalogue
    """
    permission_classes = [AllowAny]
    
    @action(detail=False, methods=['get'])
    def overview(self, request):
        # 1. On part de tous les datasets actifs
        queryset = Dataset.objects.filter(is_active=True)

        # 2. Récupération des filtres depuis l'URL (envoyés par le frontend)
        source_param = request.query_params.get('source')
        org_param = request.query_params.get('organization')
        tag_param = request.query_params.get('tag')

        # 3. Application dynamique des filtres
        if source_param:
            # Note: On filtre par le nom de la source
            queryset = queryset.filter(source__name=source_param)
        
        if org_param:
            queryset = queryset.filter(organization=org_param)

        if tag_param:
            # Si tu utilises un ArrayField ou JSONField pour les tags
            queryset = queryset.filter(tags__contains=[tag_param])

        # --- CALCUL DES STATISTIQUES SUR LE QUERYSET FILTRÉ ---

        # Total des datasets (filtrés)
        total_datasets = queryset.count()
        
        # Pour les ressources, on compte celles liées aux datasets filtrés
        total_resources = Resource.objects.filter(dataset__in=queryset).count()
        
        # Datasets par source
        # (Même si on a filtré une source unique, ce graph montrera 1 seule barre, c'est logique)
        datasets_by_source = dict(
            queryset
            .values('source__name')
            .annotate(count=Count('id'))
            .values_list('source__name', 'count')
        )
        
        # Datasets par organisation (top 10 des résultats filtrés)
        datasets_by_org = dict(
            queryset.filter(organization__isnull=False)
            .exclude(organization='')
            .values('organization')
            .annotate(count=Count('id'))
            .order_by('-count')[:10]
            .values_list('organization', 'count')
        )
        
        # Top tags (basé sur les résultats filtrés)
        from collections import Counter
        all_tags = []
        # On itère uniquement sur les datasets qui restent après filtrage
        for dataset in queryset:
            if dataset.tags: # Vérification de sécurité
                all_tags.extend(dataset.tags)
        
        top_tags = [
            {'tag': tag, 'count': count} 
            for tag, count in Counter(all_tags).most_common(10)
        ]
        
        # Moissonnages récents (7 derniers jours)
        # Note : Si on filtre par Source, on peut aussi filtrer les logs. 
        # Si on filtre par Tag/Org, ça ne s'applique pas aux logs, donc on garde le global ou on adapte.
        week_ago = datetime.now() - timedelta(days=7)
        harvest_logs_query = HarvestingLog.objects.filter(started_at__gte=week_ago)
        
        if source_param:
            harvest_logs_query = harvest_logs_query.filter(source__name=source_param)
            
        recent_harvests = harvest_logs_query.count()
        
        data = {
            'total_datasets': total_datasets,
            'total_resources': total_resources,
            'datasets_by_source': datasets_by_source,
            'datasets_by_organization': datasets_by_org,
            'top_tags': top_tags,
            'recent_harvests': recent_harvests,
        }
        
        serializer = StatisticsSerializer(data)
        return Response(serializer.data)

    @action(detail=False, methods=['get'])
    def harvest_history(self, request):
        # ... (Le reste de ton code reste inchangé)
        days = int(request.query_params.get('days', 30))
        start_date = datetime.now() - timedelta(days=days)
        
        logs = HarvestingLog.objects.filter(
            started_at__gte=start_date
        ).select_related('source').order_by('-started_at')
        
        serializer = HarvestingLogSerializer(logs, many=True)
        return Response(serializer.data)