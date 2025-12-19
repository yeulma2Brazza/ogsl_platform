import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { PDFExporter } from '../utils/pdfExporter';
import { 
  ArrowLeft, Download, ExternalLink, Calendar, User, Tag, 
  FileText, Globe, Database, Mail, Shield, Link, Hash,
  File, Layers, Package, CheckCircle, AlertCircle
} from 'lucide-react';
import axios from 'axios';

interface Dataset {
  id: number;
  external_id: string;
  name: string;
  title: string;
  description: string;
  notes: string;
  author: string;
  author_email: string;
  maintainer: string;
  maintainer_email: string;
  url: string;
  license_url: string;
  organization: string;
  tags: any; // Peut être un tableau, un objet, ou null
  groups: any; // Peut être un tableau, un objet, ou null
  metadata_created: string;
  metadata_modified: string;
  num_resources: number;
  num_tags: number;
  source_name: string;
  harvested_at: string;
  updated_at: string;
  is_active: boolean;
  resources?: Resource[];
}

interface Resource {
  id: number;
  name: string;
  description: string;
  format: string;
  mimetype: string;
  url: string;
  size: number;
  created: string;
  last_modified: string;
}
const extractTags = (tagsData: any): string[] => {
  if (!tagsData) return [];
  
  // Si c'est déjà un tableau
  if (Array.isArray(tagsData)) {
    return tagsData;
  }
  
  // Si c'est un objet avec des propriétés
  if (typeof tagsData === 'object') {
    // Essaye différentes façons d'extraire les tags
    if (tagsData.tags && Array.isArray(tagsData.tags)) {
      return tagsData.tags;
    }
    if (tagsData.names && Array.isArray(tagsData.names)) {
      return tagsData.names;
    }
    if (tagsData.values && Array.isArray(tagsData.values)) {
      return tagsData.values;
    }
    
    // Extrait les clés de l'objet
    return Object.keys(tagsData);
  }
  
  // Si c'est une chaîne, essaie de la parser
  if (typeof tagsData === 'string') {
    try {
      const parsed = JSON.parse(tagsData);
      return extractTags(parsed);
    } catch {
      return [tagsData];
    }
  }
  
  return [];
};
const DatasetDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [dataset, setDataset] = useState<Dataset | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (id) {
      fetchDataset();
    }
  }, [id]);

  const fetchDataset = async () => {
  try {
    setLoading(true);
    setError(null);
    
    // Récupère d'abord les infos de base du dataset
    const datasetResponse = await axios.get(`http://localhost:8000/api/v1/datasets/${id}/`);
    
    if (datasetResponse.data) {
      let dataset = datasetResponse.data;
      
      // Si les ressources ne sont pas incluses, les récupérer séparément
      if (!dataset.resources) {
        try {
          // Essaie de récupérer les ressources (ajuste l'URL selon ton API)
          const resourcesResponse = await axios.get(
            `http://localhost:8000/api/v1/datasets/${id}/resources/`
          );
          dataset.resources = resourcesResponse.data;
        } catch (resourceError) {
          console.log('Ressources non disponibles');
          dataset.resources = [];
        }
      }
      
      setDataset(dataset);
    }
  } catch (err: any) {
    console.error('Erreur:', err);
    setError('Impossible de charger les détails du dataset');
  } finally {
    setLoading(false);
  }
};

  const formatDate = (dateString: string | null) => {
    if (!dateString) return 'Non disponible';
    return new Date(dateString).toLocaleDateString('fr-FR', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const formatFileSize = (bytes: number | null) => {
    if (!bytes) return 'Taille inconnue';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
    return `${(bytes / (1024 * 1024 * 1024)).toFixed(1)} GB`;
  };

  const getFileIcon = (format: string) => {
    const formatLower = format?.toLowerCase() || '';
    
    if (formatLower.includes('csv') || formatLower.includes('excel')) {
      return '📊';
    } else if (formatLower.includes('json') || formatLower.includes('xml')) {
      return '{}';
    } else if (formatLower.includes('pdf')) {
      return '📄';
    } else if (formatLower.includes('zip') || formatLower.includes('rar')) {
      return '📦';
    } else if (formatLower.includes('image')) {
      return '🖼️';
    } else {
      return '📁';
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-96">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-lg text-gray-600">Chargement des détails du dataset...</p>
        </div>
      </div>
    );
  }

  if (error || !dataset) {
    return (
      <div className="p-8">
        <button
          onClick={() => navigate('/datasets')}
          className="flex items-center text-blue-600 hover:text-blue-800 mb-6"
        >
          <ArrowLeft className="h-5 w-5 mr-2" />
          Retour aux datasets
        </button>
        
        <div className="bg-red-50 border border-red-200 rounded-xl p-6 text-center">
          <AlertCircle className="h-12 w-12 text-red-600 mx-auto mb-4" />
          <h2 className="text-xl font-bold text-red-800 mb-2">Erreur</h2>
          <p className="text-red-700 mb-4">{error || 'Dataset non trouvé'}</p>
          <button
            onClick={fetchDataset}
            className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700"
          >
            Réessayer
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      {/* Navigation et actions */}
      <div className="flex flex-col md:flex-row md:items-center justify-between mb-8 gap-4">
        <button
          onClick={() => navigate('/datasets')}
          className="flex items-center text-blue-600 hover:text-blue-800"
        >
          <ArrowLeft className="h-5 w-5 mr-2" />
          Retour à la liste
        </button>
        
        <div className="flex flex-wrap gap-3">
          <button
            onClick={() => {
              if (dataset) {
                PDFExporter.exportDatasetToPDF(dataset);
              }
            }}
            className="flex items-center px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
          >
            <Download className="h-4 w-4 mr-2" />
            Exporter en PDF
          </button>
          
          {dataset.url && (
            <a
              href={dataset.url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
            >
              <ExternalLink className="h-4 w-4 mr-2" />
              Voir la source originale
            </a>
          )}
        </div>
      </div>

      {/* En-tête */}
      <div className="bg-white rounded-xl shadow-lg border border-gray-200 p-8 mb-8">
        <div className="flex items-start justify-between mb-6">
          <div className="flex-1">
            <div className="flex items-center mb-4">
              <Database className="h-6 w-6 text-blue-600 mr-3" />
              <span className="text-sm font-medium text-blue-700 bg-blue-100 px-3 py-1 rounded-full">
                {dataset.source_name}
              </span>
              <span className={`ml-3 text-sm font-medium px-3 py-1 rounded-full ${
                dataset.is_active 
                  ? 'text-green-700 bg-green-100' 
                  : 'text-red-700 bg-red-100'
              }`}>
                {dataset.is_active ? 'Actif' : 'Inactif'}
              </span>
            </div>
            
            <h1 className="text-3xl font-bold text-gray-900 mb-4">{dataset.title}</h1>
            
            <p className="text-gray-600 text-lg mb-6">
              {dataset.description || 'Aucune description disponible'}
            </p>
          </div>
        </div>

        {/* Métadonnées principales */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <div className="bg-gray-50 p-4 rounded-lg">
            <div className="flex items-center text-gray-600 mb-2">
              <FileText className="h-5 w-5 mr-2" />
              <span className="text-sm">Identifiant</span>
            </div>
            <p className="font-mono text-sm truncate" title={dataset.external_id}>
              {dataset.external_id}
            </p>
          </div>
          
          <div className="bg-gray-50 p-4 rounded-lg">
            <div className="flex items-center text-gray-600 mb-2">
              <Layers className="h-5 w-5 mr-2" />
              <span className="text-sm">Ressources</span>
            </div>
            <p className="text-xl font-bold text-gray-900">{dataset.num_resources}</p>
          </div>
          
          <div className="bg-gray-50 p-4 rounded-lg">
            <div className="flex items-center text-gray-600 mb-2">
              <Calendar className="h-5 w-5 mr-2" />
              <span className="text-sm">Dernière mise à jour</span>
            </div>
            <p className="font-medium">{formatDate(dataset.harvested_at)}</p>
          </div>
          
          <div className="bg-gray-50 p-4 rounded-lg">
            <div className="flex items-center text-gray-600 mb-2">
              <Package className="h-5 w-5 mr-2" />
              <span className="text-sm">Tags</span>
            </div>
            <p className="font-medium">{dataset.num_tags}</p>
          </div>
        </div>

        {/* Informations détaillées */}
        <div className="space-y-8">
          {/* Auteurs et contacts */}
          {(dataset.author || dataset.maintainer) && (
            <div>
              <h2 className="text-xl font-semibold text-gray-800 mb-4 flex items-center">
                <User className="h-5 w-5 mr-2" />
                Contacts
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {dataset.author && (
                  <div className="bg-white border border-gray-200 rounded-lg p-4">
                    <h3 className="font-medium text-gray-700 mb-2">Auteur</h3>
                    <p className="text-gray-900">{dataset.author}</p>
                    {dataset.author_email && (
                      <div className="flex items-center mt-2 text-blue-600">
                        <Mail className="h-4 w-4 mr-2" />
                        <a href={`mailto:${dataset.author_email}`} className="text-sm">
                          {dataset.author_email}
                        </a>
                      </div>
                    )}
                  </div>
                )}
                
                {dataset.maintainer && (
                  <div className="bg-white border border-gray-200 rounded-lg p-4">
                    <h3 className="font-medium text-gray-700 mb-2">Mainteneur</h3>
                    <p className="text-gray-900">{dataset.maintainer}</p>
                    {dataset.maintainer_email && (
                      <div className="flex items-center mt-2 text-blue-600">
                        <Mail className="h-4 w-4 mr-2" />
                        <a href={`mailto:${dataset.maintainer_email}`} className="text-sm">
                          {dataset.maintainer_email}
                        </a>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Organisation */}
          {dataset.organization && (
            <div>
              <h2 className="text-xl font-semibold text-gray-800 mb-4 flex items-center">
                <Globe className="h-5 w-5 mr-2" />
                Organisation
              </h2>
              <div className="bg-white border border-gray-200 rounded-lg p-6">
                <p className="text-lg font-medium text-gray-900">{dataset.organization}</p>
              </div>
            </div>
          )}

          {/* Tags - Version robuste */}
<div>
  <h2 className="text-xl font-semibold text-gray-800 mb-4 flex items-center">
    <Tag className="h-5 w-5 mr-2" />
    Mots-clés
    {dataset.num_tags > 0 && (
      <span className="ml-2 text-sm text-gray-500">
        ({dataset.num_tags})
      </span>
    )}
  </h2>
  
  {(() => {
    // Gestion flexible des tags
    let tagsToDisplay: string[] = [];
    
    if (dataset.tags) {
      if (Array.isArray(dataset.tags)) {
        tagsToDisplay = dataset.tags.map(tag => 
          typeof tag === 'string' ? tag : 
          typeof tag === 'object' && tag.name ? tag.name : 
          String(tag)
        );
      } else if (typeof dataset.tags === 'object') {
        // Si c'est un objet, essaie d'extraire les valeurs
        if (dataset.tags.constructor === Object) {
          tagsToDisplay = Object.values(dataset.tags)
            .filter(value => value && typeof value === 'string')
            .map(String);
        }
      } else if (typeof dataset.tags === 'string') {
        // Si c'est une chaîne JSON
        try {
          const parsed = JSON.parse(dataset.tags);
          if (Array.isArray(parsed)) {
            tagsToDisplay = parsed.map(String);
          }
        } catch {
          tagsToDisplay = [dataset.tags];
        }
      }
    }
    
    if (tagsToDisplay.length > 0) {
      return (
        <div className="flex flex-wrap gap-2">
          {tagsToDisplay.slice(0, 15).map((tag, index) => (
            <span
              key={index}
              className="px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-sm font-medium hover:bg-blue-200 transition-colors"
              title={tag}
            >
              {tag.length > 20 ? tag.substring(0, 20) + '...' : tag}
            </span>
          ))}
          {tagsToDisplay.length > 15 && (
            <span className="px-3 py-1 text-gray-500 text-sm self-center">
              +{tagsToDisplay.length - 15} autres
            </span>
          )}
        </div>
      );
    } else {
      return (
        <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
          <p className="text-gray-500 italic">Aucun tag disponible</p>
        </div>
      );
    }
  })()}
</div>
          {/* Notes supplémentaires */}
          {dataset.notes && (
            <div>
              <h2 className="text-xl font-semibold text-gray-800 mb-4">Notes</h2>
              <div className="bg-white border border-gray-200 rounded-lg p-6">
                <p className="text-gray-700 whitespace-pre-line">{dataset.notes}</p>
              </div>
            </div>
          )}

          {/* Informations techniques */}
          <div>
            <h2 className="text-xl font-semibold text-gray-800 mb-4">Informations techniques</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              <div className="bg-gray-50 p-4 rounded-lg">
                <p className="text-sm text-gray-600 mb-1">Nom technique</p>
                <p className="font-mono text-sm">{dataset.name}</p>
              </div>
              
              {dataset.license_url && (
                <div className="bg-gray-50 p-4 rounded-lg">
                  <p className="text-sm text-gray-600 mb-1">Licence</p>
                  <a 
                    href={dataset.license_url} 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="text-blue-600 hover:underline text-sm"
                  >
                    Voir la licence
                  </a>
                </div>
              )}
              
              <div className="bg-gray-50 p-4 rounded-lg">
                <p className="text-sm text-gray-600 mb-1">URL du dataset</p>
                <a 
                  href={dataset.url} 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="text-blue-600 hover:underline text-sm truncate block"
                  title={dataset.url}
                >
                  {dataset.url}
                </a>
              </div>
              
              <div className="bg-gray-50 p-4 rounded-lg">
                <p className="text-sm text-gray-600 mb-1">Créé le</p>
                <p className="text-sm">{formatDate(dataset.metadata_created)}</p>
              </div>
              
              <div className="bg-gray-50 p-4 rounded-lg">
                <p className="text-sm text-gray-600 mb-1">Modifié le</p>
                <p className="text-sm">{formatDate(dataset.metadata_modified)}</p>
              </div>
              
              <div className="bg-gray-50 p-4 rounded-lg">
                <p className="text-sm text-gray-600 mb-1">Harvesté le</p>
                <p className="text-sm">{formatDate(dataset.harvested_at)}</p>
              </div>
            </div>
          </div>

          {/* Ressources (si disponibles) */}
          {dataset.resources && dataset.resources.length > 0 && (
            <div>
              <h2 className="text-xl font-semibold text-gray-800 mb-4 flex items-center">
                <File className="h-5 w-5 mr-2" />
                Ressources ({dataset.resources.length})
              </h2>
              <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
                <div className="divide-y divide-gray-200">
                  {dataset.resources.map((resource) => (
                    <div key={resource.id} className="p-6 hover:bg-gray-50">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center mb-2">
                            <span className="text-xl mr-3">{getFileIcon(resource.format)}</span>
                            <h3 className="font-medium text-gray-900">{resource.name}</h3>
                            {resource.format && (
                              <span className="ml-3 px-2 py-1 bg-gray-100 text-gray-700 text-xs rounded">
                                {resource.format.toUpperCase()}
                              </span>
                            )}
                          </div>
                          
                          {resource.description && (
                            <p className="text-gray-600 text-sm mb-3">{resource.description}</p>
                          )}
                          
                          <div className="flex flex-wrap items-center gap-4 text-sm text-gray-500">
                            {resource.size && (
                              <span>📦 {formatFileSize(resource.size)}</span>
                            )}
                            {resource.created && (
                              <span>📅 {formatDate(resource.created)}</span>
                            )}
                            {resource.mimetype && (
                              <span className="font-mono">{resource.mimetype}</span>
                            )}
                          </div>
                        </div>
                        
                        <div className="ml-4 flex items-center space-x-3">
                          {resource.url && (
                            <a
                              href={resource.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="p-2 text-blue-600 hover:text-blue-800"
                              title="Télécharger"
                            >
                              <Download className="h-5 w-5" />
                            </a>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Accès API */}
          <div className="bg-blue-50 border border-blue-200 rounded-xl p-6">
            <h3 className="text-lg font-semibold text-blue-900 mb-3 flex items-center">
              <Link className="h-5 w-5 mr-2" />
              Accès via API
            </h3>
            <p className="text-blue-800 mb-4">
              Ce dataset est également accessible via les différentes APIs
            </p>
            <div className="flex flex-wrap gap-3">
              <a
                href={`http://localhost:8000/api/v1/datasets/${dataset.id}/`}
                target="_blank"
                rel="noopener noreferrer"
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center"
              >
                <Hash className="h-4 w-4 mr-2" />
                API REST (JSON)
              </a>
              <a
                href="http://localhost:8000/graphql/"
                target="_blank"
                rel="noopener noreferrer"
                className="px-4 py-2 border border-blue-600 text-blue-600 rounded-lg hover:bg-blue-50 flex items-center"
              >
                <Database className="h-4 w-4 mr-2" />
                GraphQL Playground
              </a>
              <a
                href="http://localhost:8000/api/docs/"
                target="_blank"
                rel="noopener noreferrer"
                className="px-4 py-2 border border-gray-600 text-gray-700 rounded-lg hover:bg-gray-50 flex items-center"
              >
                <FileText className="h-4 w-4 mr-2" />
                Documentation Swagger
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DatasetDetail;