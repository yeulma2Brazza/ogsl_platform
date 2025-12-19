from rest_framework import permissions


class IsAdminOrReadOnly(permissions.BasePermission):
    """
    Lecture: Tout le monde (GET, HEAD, OPTIONS)
    Écriture: Admin seulement (POST, PUT, PATCH, DELETE)
    """
    
    def has_permission(self, request, view):
        # Lecture autorisée pour tous
        if request.method in permissions.SAFE_METHODS:
            return True
        
        # Écriture uniquement pour les admins
        return request.user and request.user.is_staff


class IsAuthenticatedForWrite(permissions.BasePermission):

    def has_permission(self, request, view):
        # Lecture autorisée pour tous
        if request.method in permissions.SAFE_METHODS:
            return True
        
        # Écriture pour utilisateurs authentifiés
        return request.user and request.user.is_authenticated