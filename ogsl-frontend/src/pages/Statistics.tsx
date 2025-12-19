import React, { useEffect, useState, useMemo } from 'react';
import axios from 'axios';
import {
  BarChart, Bar, LineChart, Line, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer
} from 'recharts';
import { PDFExporter } from '../utils/pdfExporter';
import { Download } from 'lucide-react';

interface StatisticsData {
  total_datasets: number;
  total_resources: number;
  datasets_by_source: Record<string, number>;
  datasets_by_organization: Record<string, number>;
  top_tags: Array<{ tag: string; count: number }>;
  recent_harvests: number;
}

const Statistics: React.FC = () => {
  const [data, setData] = useState<StatisticsData | null>(null);
  const [filteredData, setFilteredData] = useState<StatisticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedSource, setSelectedSource] = useState<string>('');
  const [selectedOrg, setSelectedOrg] = useState<string>('');
  const [selectedTag, setSelectedTag] = useState<string>('');
  const [availableSources, setAvailableSources] = useState<string[]>([]);
  const [availableOrgs, setAvailableOrgs] = useState<string[]>([]);
  const [availableTags, setAvailableTags] = useState<string[]>([]);

  const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884D8', '#A4DE6C', '#D0ED57', '#FF6B6B'];

  useEffect(() => {
    fetchStatistics();
  }, []);

  const fetchStatistics = async () => {
    try {
      setLoading(true);
      const response = await axios.get('http://localhost:8000/api/v1/statistics/overview/');
      const responseData = response.data;
      setData(responseData);
      setFilteredData(responseData); // Initialiser les données filtrées

      // Extraire les sources, organisations et tags uniques
      const sources = Object.keys(responseData.datasets_by_source);
      const orgs = Object.keys(responseData.datasets_by_organization);
      const tags = responseData.top_tags.map((tag: { tag: string; count: number }) => tag.tag);

      setAvailableSources(sources);
      setAvailableOrgs(orgs);
      setAvailableTags(tags);
    } catch (error) {
      console.error('Erreur lors de la récupération des statistiques:', error);
    } finally {
      setLoading(false);
    }
  };

  const applyFilters = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();

      if (selectedSource) params.append('source', selectedSource);
      if (selectedOrg) params.append('organization', selectedOrg);
      if (selectedTag) params.append('tag', selectedTag);

      const response = await axios.get(`http://localhost:8000/api/v1/statistics/overview/?${params.toString()}`);
      setFilteredData(response.data);
    } catch (error) {
      console.error('Erreur lors de l\'application des filtres:', error);
    } finally {
      setLoading(false);
    }
  };

  // Utiliser data si filteredData est null
  const displayData = filteredData || data;

  // Vérification de sécurité pour displayData
  if (!displayData && !loading) {
    return (
      <div className="text-center py-8">
        <p className="text-red-600">Impossible de charger les statistiques</p>
      </div>
    );
  }

  // Préparer les données pour les graphiques avec vérification de sécurité
  const sourceData = useMemo(() => {
    if (!displayData) return [];
    return Object.entries(displayData.datasets_by_source)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value);
  }, [displayData]);

  const orgData = useMemo(() => {
    if (!displayData) return [];
    return Object.entries(displayData.datasets_by_organization)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 10);
  }, [displayData]);

  const tagData = useMemo(() => {
    if (!displayData) return [];
    return displayData.top_tags.map(tag => ({
      name: tag.tag,
      value: tag.count
    }));
  }, [displayData]);

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="text-lg text-gray-600">Chargement des statistiques...</div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* En-tête avec bouton d'export */}
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Statistiques détaillées</h1>
        <div className="flex items-center justify-between mt-2">
          <p className="text-gray-600">Analyses et visualisations des données</p>
          <button
            onClick={() => {
              if (displayData) {
                PDFExporter.exportStatisticsToPDF(displayData);
              }
            }}
            className="flex items-center px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
          >
            <Download className="h-4 w-4 mr-2" />
            Exporter le rapport
          </button>
        </div>
      </div>

      {/* Filtres */}
      <div className="bg-white rounded-xl shadow p-6 border border-gray-200">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Source</label>
            <select
              value={selectedSource}
              onChange={(e) => setSelectedSource(e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="">Toutes les sources</option>
              {availableSources.map(source => (
                <option key={source} value={source}>{source}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Organisation</label>
            <select
              value={selectedOrg}
              onChange={(e) => setSelectedOrg(e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="">Toutes les organisations</option>
              {availableOrgs.map(org => (
                <option key={org} value={org}>{org}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Tag</label>
            <select
              value={selectedTag}
              onChange={(e) => setSelectedTag(e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="">Tous les tags</option>
              {availableTags.map(tag => (
                <option key={tag} value={tag}>{tag}</option>
              ))}
            </select>
          </div>
        </div>
        <div className="mt-4">
          <button
            onClick={applyFilters}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            Appliquer les filtres
          </button>
        </div>
      </div>

      {/* Cartes de résumé */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white rounded-xl shadow p-6">
          <h3 className="text-lg font-medium text-gray-600">Total Datasets</h3>
          <p className="text-3xl font-bold text-gray-900 mt-2">{displayData?.total_datasets}</p>
        </div>
        <div className="bg-white rounded-xl shadow p-6">
          <h3 className="text-lg font-medium text-gray-600">Total Resources</h3>
          <p className="text-3xl font-bold text-gray-900 mt-2">{displayData?.total_resources}</p>
        </div>
        <div className="bg-white rounded-xl shadow p-6">
          <h3 className="text-lg font-medium text-gray-600">Sources</h3>
          <p className="text-3xl font-bold text-gray-900 mt-2">{sourceData.length}</p>
        </div>
        <div className="bg-white rounded-xl shadow p-6">
          <h3 className="text-lg font-medium text-gray-600">Harvests récents</h3>
          <p className="text-3xl font-bold text-gray-900 mt-2">{displayData?.recent_harvests}</p>
        </div>
      </div>

      {/* Graphique 1: Datasets par source */}
      <div className="bg-white rounded-xl shadow p-6">
        <h2 className="text-xl font-semibold text-gray-800 mb-6">Répartition par source</h2>
        <div className="h-80">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={sourceData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="name" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Bar dataKey="value" fill="#8884d8" name="Nombre de datasets" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Graphique 2: Top organisations */}
      <div className="bg-white rounded-xl shadow p-6">
        <h2 className="text-xl font-semibold text-gray-800 mb-6">Top 10 organisations</h2>
        <div className="h-80">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={orgData} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis type="number" />
              <YAxis type="category" dataKey="name" width={150} />
              <Tooltip />
              <Legend />
              <Bar dataKey="value" fill="#82ca9d" name="Datasets" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Graphique 3: Tags populaires */}
      <div className="bg-white rounded-xl shadow p-6">
        <h2 className="text-xl font-semibold text-gray-800 mb-6">Distribution des tags</h2>
        <div className="h-80">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={tagData}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={({ name, percent }) => {
                  const percentage = percent !== undefined ? percent * 100 : 0;
                  return `${name}: ${percentage.toFixed(0)}%`;
                }}
                outerRadius={80}
                fill="#8884d8"
                dataKey="value"
              >
                {tagData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Graphique 4: Évolution temporelle */}
      <div className="bg-white rounded-xl shadow p-6">
        <h2 className="text-xl font-semibold text-gray-800 mb-6">Évolution temporelle</h2>
        <div className="h-80">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={sourceData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="name" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Line type="monotone" dataKey="value" stroke="#8884d8" name="Datasets" />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};

export default Statistics;
