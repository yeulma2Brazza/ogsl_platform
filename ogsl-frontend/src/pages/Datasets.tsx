import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, Filter, Download, ExternalLink, Database, Tag, Building, Calendar } from 'lucide-react';
import { PDFExporter } from '../utils/pdfExporter';
import axios from 'axios';

interface Dataset {
  id: number;
  title: string;
  description?: string;
  source_name: string;
  organization?: string;
  num_resources: number;
  tags: string[];
  harvested_at: string;
}

const Datasets: React.FC = () => {
  const [datasets, setDatasets] = useState<Dataset[]>([]);
  const [filteredDatasets, setFilteredDatasets] = useState<Dataset[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSource, setSelectedSource] = useState('');
  const [selectedOrg, setSelectedOrg] = useState('');
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [availableSources, setAvailableSources] = useState<string[]>([]);
  const [availableTags, setAvailableTags] = useState<string[]>([]);
  const [availableOrgs, setAvailableOrgs] = useState<string[]>([]);
  const [pagination, setPagination] = useState({
    count: 0,
    next: null as string | null,
    previous: null as string | null,
    currentPage: 1,
  });

  const fetchDatasets = async (url: string = 'http://localhost:8000/api/v1/datasets/') => {
    try {
      setLoading(true);
      const response = await axios.get(url);
      const data = response.data;

      setDatasets(data.results || data.data || []);
      setFilteredDatasets(data.results || data.data || []);

      setPagination({
        count: data.count || (data.results?.length || data.data?.length || 0),
        next: data.next,
        previous: data.previous,
        currentPage: url.includes('page=') ? parseInt(url.split('page=')[1]) : 1,
      });

      // Extraire les sources, tags et organisations uniques
      const sources = Array.from(new Set((data.results || data.data || []).map((d: Dataset) => d.source_name)));
      const tags = Array.from(new Set((data.results || data.data || []).flatMap((d: Dataset) => d.tags || [])));
      const orgs = Array.from(new Set((data.results || data.data || []).map((d: Dataset) => d.organization).filter(Boolean)));

      setAvailableSources(sources as string[]);
      setAvailableTags(tags as string[]);
      setAvailableOrgs(orgs as string[]);
      setError(null);
    } catch (error) {
      console.error('Erreur lors du chargement des datasets:', error);
      setError('Impossible de charger les datasets. Vérifiez votre connexion ou réessayez plus tard.');
    } finally {
      setLoading(false);
    }
  };

const fetchDatasetsWithFilters = async () => {
  try {
    setLoading(true);
    const params = new URLSearchParams();

    if (searchQuery) params.append('search', searchQuery);
    if (selectedSource) params.append('source_name', selectedSource);
    if (selectedOrg) params.append('organization', selectedOrg);
    if (selectedTags.length > 0) params.append('tags', selectedTags.join(','));
    if (startDate) params.append('start_date', startDate);
    if (endDate) params.append('end_date', endDate);

    const response = await axios.get(`http://localhost:8000/api/v1/datasets/?${params.toString()}`);
    const data = response.data;

    setDatasets(data.results || data || []);
    setFilteredDatasets(data.results || data || []);

    setPagination({
      count: data.count || (data.results?.length || data?.length || 0),
      next: data.next,
      previous: data.previous,
      currentPage: 1,
    });

    // Extraire les sources uniques
    const sources = Array.from(
      new Set(
        (data.results || data || []).map((d: Dataset) => d.source_name)
      )
    ) as string[];

    // Extraire les organisations uniques
    const orgs = Array.from(
      new Set(
        (data.results || data || []).map((d: Dataset) => d.organization).filter(Boolean)
      )
    ) as string[];

    // Extraire les tags uniques
    const tags = Array.from(
      new Set(
        (data.results || data || []).flatMap((d: Dataset) => d.tags || [])
      )
    ) as string[];

    setAvailableSources(sources);
    setAvailableOrgs(orgs);
    setAvailableTags(tags);
    setError(null);
  } catch (error) {
    console.error('Erreur lors du chargement des datasets:', error);
    setError('Impossible de charger les datasets. Vérifiez votre connexion ou réessayez plus tard.');
  } finally {
    setLoading(false);
  }
};


  useEffect(() => {
    fetchDatasetsWithFilters();
  }, [searchQuery, selectedSource, selectedOrg, selectedTags, startDate, endDate]);

  const handleTagToggle = (tag: string) => {
    setSelectedTags(prev =>
      prev.includes(tag) ? prev.filter(t => t !== tag) : [...prev, tag]
    );
  };

  const handleReset = () => {
    setSearchQuery('');
    setSelectedSource('');
    setSelectedOrg('');
    setSelectedTags([]);
    setStartDate('');
    setEndDate('');
    fetchDatasets();
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('fr-FR', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="text-lg text-gray-600">Chargement des datasets...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded mb-4">
        <strong>Erreur:</strong> {error}
        <button
          onClick={() => fetchDatasets()}
          className="ml-4 px-3 py-1 bg-red-600 text-white rounded hover:bg-red-700"
        >
          Réessayer
        </button>
      </div>
    );
  }

  return (
    <div id="datasets-content" className="space-y-6">
      {/* En-tête */}
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Jeux de données</h1>
        <div className="flex items-center justify-between mt-2">
          <p className="text-gray-600">
            {pagination.count} datasets disponibles
          </p>
          <button
            onClick={() => {
              const element = document.getElementById('datasets-content');
              if (element) {
                PDFExporter.exportElementToPDF(element, {
                  title: 'Liste des Datasets OGSL',
                  filename: `datasets-ogsl-${new Date().toISOString().split('T')[0]}.pdf`
                });
              }
            }}
            className="flex items-center px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
          >
            <Download className="h-4 w-4 mr-2" />
            Exporter la liste
          </button>
        </div>
      </div>

      {/* Barre de recherche et filtres */}
      <div className="bg-white rounded-xl shadow p-6 border border-gray-200">
        <div className="space-y-6">
          {/* Barre de recherche */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-5 w-5" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Rechercher par titre, description..."
              className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>

          {/* Filtres avancés */}
<div className="grid grid-cols-1 md:grid-cols-4 gap-4">
  {/* Filtre par source */}
  <div>
    <label className="block text-sm font-medium text-gray-700 mb-2">
      <Database className="inline-block h-4 w-4 mr-1" />
      Catalogue
    </label>
    <select
      value={selectedSource}
      onChange={(e) => setSelectedSource(e.target.value)}
      className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
    >
      <option value="">Tous les catalogues</option>
      {availableSources.map(source => (
        <option key={source} value={source}>
          {source}
        </option>
      ))}
    </select>
  </div>

  {/* Filtre par organisation (producteur) */}
  <div>
    <label className="block text-sm font-medium text-gray-700 mb-2">
      <Building className="inline-block h-4 w-4 mr-1" />
      Producteur
    </label>
    <select
      value={selectedOrg}
      onChange={(e) => setSelectedOrg(e.target.value)}
      className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
    >
      <option value="">Tous les producteurs</option>
      {availableOrgs.map(org => (
        <option key={org} value={org}>
          {org}
        </option>
      ))}
    </select>
  </div>

  {/* Filtre par date */}
  <div>
    <label className="block text-sm font-medium text-gray-700 mb-2">
      <Calendar className="inline-block h-4 w-4 mr-1" />
      Date de mise à jour
    </label>
<div className="flex flex-col gap-2">
  <input
    type="date"
    value={startDate}
    onChange={(e) => setStartDate(e.target.value)}
    className="w-full pl-3 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
  />
  <input
    type="date"
    value={endDate}
    onChange={(e) => setEndDate(e.target.value)}
    className="w-full pl-3 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
  />
</div>

  </div>

  {/* Bouton de réinitialisation */}
  <div className="flex items-end">
    <button
      onClick={handleReset}
      className="w-full px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors h-[44px]"
    >
      Réinitialiser
    </button>
  </div>
</div>


          {/* Filtre par tags (mots-clés/thématiques) */}
          {availableTags.length > 0 && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                <Tag className="inline-block h-4 w-4 mr-1" />
                Mots-clés / Thématiques
              </label>
              <div className="flex flex-wrap gap-2">
                {availableTags.slice(0, 20).map(tag => (
                  <button
                    key={tag}
                    onClick={() => handleTagToggle(tag)}
                    className={`px-3 py-1 rounded-full text-xs transition-colors ${
                      selectedTags.includes(tag)
                        ? 'bg-blue-600 text-white'
                        : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                    }`}
                  >
                    {tag}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Résultats */}
      <div className="bg-white rounded-xl shadow border border-gray-200 overflow-hidden">
        {filteredDatasets.length === 0 ? (
          <div className="p-8 text-center">
            <p className="text-gray-600">Aucun dataset trouvé avec ces critères.</p>
            <button
              onClick={handleReset}
              className="mt-4 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              Réinitialiser les filtres
            </button>
          </div>
        ) : (
          <>
            {/* Liste des datasets */}
            <div className="divide-y divide-gray-200">
              {filteredDatasets.map((dataset) => (
                <div key={dataset.id} className="p-6 hover:bg-gray-50 transition-colors">
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                    <div className="flex-1">
                      <div className="flex items-start justify-between">
                        <div>
                          <h3 className="text-lg font-semibold text-gray-900">
                            <Link to={`/datasets/${dataset.id}`} className="hover:text-blue-600">
                              {dataset.title}
                            </Link>
                          </h3>
                          <p className="text-gray-600 mt-1 line-clamp-2">
                            {dataset.description || 'Pas de description disponible'}
                          </p>
                        </div>
                        <span className="ml-4 px-3 py-1 bg-green-100 text-green-800 text-sm rounded-full whitespace-nowrap">
                          {dataset.num_resources} ressource(s)
                        </span>
                      </div>

                      <div className="mt-4 flex flex-wrap items-center gap-4 text-sm text-gray-500">
                        <span className="flex items-center">
                          <Database className="h-4 w-4 mr-1" />
                          {dataset.source_name}
                        </span>
                        {dataset.organization && (
                          <span className="flex items-center">
                            <Building className="h-4 w-4 mr-1" />
                            {dataset.organization}
                          </span>
                        )}
                        <span className="flex items-center">
                          <Calendar className="h-4 w-4 mr-1" />
                          {formatDate(dataset.harvested_at)}
                        </span>
                      </div>

                      {dataset.tags && dataset.tags.length > 0 && (
                        <div className="mt-3 flex flex-wrap gap-2">
                          {dataset.tags.slice(0, 5).map(tag => (
                            <span
                              key={tag}
                              className="px-2 py-1 bg-gray-100 text-gray-700 text-xs rounded"
                            >
                              {tag}
                            </span>
                          ))}
                          {dataset.tags.length > 5 && (
                            <span className="px-2 py-1 text-gray-500 text-xs">
                              +{dataset.tags.length - 5} autres
                            </span>
                          )}
                        </div>
                      )}
                    </div>

                    <div className="flex items-center space-x-3">
                      <a
                        href={`http://localhost:8000/api/v1/datasets/${dataset.id}/`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-2 text-gray-400 hover:text-blue-600"
                        title="Voir l'API"
                      >
                        <ExternalLink className="h-5 w-5" />
                      </a>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Pagination */}
            <div className="flex justify-between items-center px-6 py-4 border-t border-gray-200">
              <button
                onClick={() => pagination.previous && fetchDatasets(pagination.previous)}
                disabled={!pagination.previous}
                className="px-4 py-2 border rounded-lg disabled:opacity-50"
              >
                Précédent
              </button>
              <span className="text-sm text-gray-700">
                Page {pagination.currentPage}
              </span>
              <button
                onClick={() => pagination.next && fetchDatasets(pagination.next)}
                disabled={!pagination.next}
                className="px-4 py-2 border rounded-lg disabled:opacity-50"
              >
                Suivant
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default Datasets;
