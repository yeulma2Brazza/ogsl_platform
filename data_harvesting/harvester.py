"""
Harvester pour récupérer les données des catalogues CKAN
"""
import requests
import logging
from datetime import datetime
from typing import Dict, List, Optional
from django.utils import timezone

logger = logging.getLogger(__name__)


class CKANHarvester:
    """
    Classe pour moissonner les données des catalogues CKAN
    """
    
    # URLs des APIs CKAN
    API_ENDPOINTS = {
        'OPENGOUV': 'https://open.canada.ca/data/api/3/action/',
        'CANWIN': 'https://canwin-datahub.ad.umanitoba.ca/data/api/3/action/',
        'DONNEES_QC': 'https://www.donneesquebec.ca/recherche/api/3/action/',
        'BOREALIS': 'https://borealisdata.ca/api/3/action/',
    }
    
    def __init__(self, source_name: str):
        """
        Initialiser le harvester pour une source donnée
        
        """
        if source_name not in self.API_ENDPOINTS:
            raise ValueError(f"Source inconnue: {source_name}")
        
        self.source_name = source_name
        self.api_base_url = self.API_ENDPOINTS[source_name]
        self.session = requests.Session()
        self.session.headers.update({
            'User-Agent': 'OGSL-Platform/1.0',
            'Accept': 'application/json'
        })
    
    def _make_request(self, endpoint: str, params: Optional[Dict] = None) -> Optional[Dict]:
        """
        Effectuer une requête à l'API CKAN
        """
        url = f"{self.api_base_url}{endpoint}"
        
        try:
            response = self.session.get(url, params=params, timeout=30)
            response.raise_for_status()
            
            data = response.json()
            
            if not data.get('success', False):
                logger.error(f"Erreur API CKAN: {data.get('error', 'Unknown error')}")
                return None
            
            return data.get('result')
        
        except requests.exceptions.RequestException as e:
            logger.error(f"Erreur de requête vers {url}: {str(e)}")
            return None
        except ValueError as e:
            logger.error(f"Erreur de parsing JSON: {str(e)}")
            return None
    
    def search_packages(self, query: str = "*:*", rows: int = 100, 
                       start: int = 0, filters: Optional[Dict] = None) -> Optional[Dict]:
        """
        Rechercher des packages (datasets) dans le catalogue
        """
        params = {
            'q': query,
            'rows': rows,
            'start': start,
            'include_private': False,
        }
        
        if filters:
            # Ajouter les filtres à la requête
            fq_parts = []
            for key, value in filters.items():
                if isinstance(value, list):
                    fq_parts.append(f"{key}:({' OR '.join(value)})")
                else:
                    fq_parts.append(f"{key}:{value}")
            
            if fq_parts:
                params['fq'] = ' AND '.join(fq_parts)
        
        return self._make_request('package_search', params)
    
    def get_package_details(self, package_id: str) -> Optional[Dict]:
        """
        Récupérer les détails d'un package spécifique
        """
        return self._make_request('package_show', {'id': package_id})
    
    def harvest_all(self, keywords: Optional[List[str]] = None, 
                   max_results: int = 1000) -> List[Dict]:
        """
        Moissonner tous les datasets correspondant aux critères
        """
        all_datasets = []
        rows_per_page = 100
        start = 0
        
        # Construire la requête
        if keywords:
            query = ' OR '.join([f'"{kw}"' for kw in keywords])
        else:
            query = "*:*"
        
        logger.info(f"Début du moissonnage de {self.source_name} avec query: {query}")
        
        while start < max_results:
            result = self.search_packages(query=query, rows=rows_per_page, start=start)
            
            if not result:
                logger.warning(f"Aucun résultat pour start={start}")
                break
            
            datasets = result.get('results', [])
            if not datasets:
                logger.info("Aucun dataset supplémentaire trouvé")
                break
            
            all_datasets.extend(datasets)
            logger.info(f"Récupéré {len(datasets)} datasets (total: {len(all_datasets)})")
            
            # Vérifier si on a atteint la fin
            total_count = result.get('count', 0)
            if start + rows_per_page >= total_count:
                logger.info(f"Tous les datasets ont été récupérés ({total_count} total)")
                break
            
            start += rows_per_page
        
        logger.info(f"Moissonnage terminé: {len(all_datasets)} datasets récupérés")
        return all_datasets
    

    """
        Normaliser un dataset CKAN vers le schéma commun
        """
    def normalize_dataset(self, raw_dataset: Dict) -> Dict:
        return {
            'external_id': raw_dataset.get('id'),
            'name': raw_dataset.get('name'),
            'title': raw_dataset.get('title', raw_dataset.get('name')),
            'description': raw_dataset.get('notes', ''),
            'author': raw_dataset.get('author'),
            'author_email': raw_dataset.get('author_email'),
            'maintainer': raw_dataset.get('maintainer'),
            'maintainer_email': raw_dataset.get('maintainer_email'),
            'url': raw_dataset.get('url'),
            'license_url': raw_dataset.get('license_url'),
            'organization': raw_dataset.get('organization', {}).get('title') 
                          if isinstance(raw_dataset.get('organization'), dict) 
                          else raw_dataset.get('organization'),
            'tags': [tag.get('name') if isinstance(tag, dict) else tag 
                    for tag in raw_dataset.get('tags', [])],
            'groups': [group.get('name') if isinstance(group, dict) else group 
                      for group in raw_dataset.get('groups', [])],
            'metadata_created': raw_dataset.get('metadata_created'),
            'metadata_modified': raw_dataset.get('metadata_modified'),
            'num_resources': raw_dataset.get('num_resources', 0),
            'num_tags': raw_dataset.get('num_tags', 0),
            'resources': self._normalize_resources(raw_dataset.get('resources', [])),
            'extra_data': {
                'type': raw_dataset.get('type'),
                'state': raw_dataset.get('state'),
                'revision_id': raw_dataset.get('revision_id'),
                'extras': raw_dataset.get('extras', []),
            }
        }

    """
    Normaliser les ressources d'un dataset
    """ 
    def _normalize_resources(self, resources: List[Dict]) -> List[Dict]:

        normalized = []
        
        for resource in resources:
            normalized.append({
                'external_id': resource.get('id'),
                'name': resource.get('name', ''),
                'description': resource.get('description', ''),
                'format': resource.get('format', ''),
                'mimetype': resource.get('mimetype'),
                'resource_type': resource.get('resource_type'),
                'url': resource.get('url'),
                'size': resource.get('size'),
                'created': resource.get('created'),
                'last_modified': resource.get('last_modified'),
                'extra_data': {
                    key: value for key, value in resource.items()
                    if key not in ['id', 'name', 'description', 'format', 
                                  'mimetype', 'resource_type', 'url', 'size', 
                                  'created', 'last_modified']
                }
            })
        
        return normalized


def harvest_source(source_name: str, keywords: Optional[List[str]] = None) -> Dict:
    """
    Fonction utilitaire pour moissonner une source
    """
    start_time = datetime.now()
    
    try:
        harvester = CKANHarvester(source_name)
        raw_datasets = harvester.harvest_all(keywords=keywords)
        
        # Normaliser tous les datasets
        normalized_datasets = [
            harvester.normalize_dataset(ds) for ds in raw_datasets
        ]
        
        duration = (datetime.now() - start_time).total_seconds()
        
        return {
            'success': True,
            'source': source_name,
            'datasets_count': len(normalized_datasets),
            'datasets': normalized_datasets,
            'duration_seconds': duration,
            'error': None
        }
    
    except Exception as e:
        duration = (datetime.now() - start_time).total_seconds()
        logger.error(f"Erreur lors du moissonnage de {source_name}: {str(e)}")
        
        return {
            'success': False,
            'source': source_name,
            'datasets_count': 0,
            'datasets': [],
            'duration_seconds': duration,
            'error': str(e)
        }

