from django.urls import path, include
from rest_framework.routers import DefaultRouter
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView
from .views import (
    DataSourceViewSet,
    DatasetViewSet,
    ResourceViewSet,
    HarvestingLogViewSet,
    StatisticsViewSet
)
from .views import current_user
# Router pour les ViewSets
router = DefaultRouter()
router.register(r'sources', DataSourceViewSet, basename='datasource')
router.register(r'datasets', DatasetViewSet, basename='dataset')
router.register(r'resources', ResourceViewSet, basename='resource')
router.register(r'logs', HarvestingLogViewSet, basename='harvestinglog')
router.register(r'statistics', StatisticsViewSet, basename='statistics')

urlpatterns = [
    path('', include(router.urls)),
    
    # Authentification JWT
    path('auth/token/', TokenObtainPairView.as_view(), name='token_obtain_pair'),
    path('auth/token/refresh/', TokenRefreshView.as_view(), name='token_refresh'),
    path('users/me/', current_user, name='current-user'),
]