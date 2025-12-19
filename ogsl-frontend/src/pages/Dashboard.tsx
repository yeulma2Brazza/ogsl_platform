import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, PieChart, Pie, Cell } from 'recharts';
import { Database, FileText, Cloud, TrendingUp } from 'lucide-react';
import { PDFExporter } from '../utils/pdfExporter';
import { Download } from 'lucide-react';

interface DashboardStats {
  total_datasets: number;
  total_resources: number;
  total_sources: number;
  datasets_by_source: Record<string, number>;
  top_tags: Array<{ tag: string; count: number }>;
}

const Dashboard: React.FC = () => {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      
      // Récupère les statistiques depuis l'API Django
      const statsResponse = await axios.get('http://localhost:8000/api/v1/statistics/overview/');
      const statsData = statsResponse.data;
      
      // Récupère la liste des sources
      const sourcesResponse = await axios.get('http://localhost:8000/api/v1/sources/');
      const total_sources = sourcesResponse.data.count;
      
      setStats({
        ...statsData,
        total_sources
      });
      
    } catch (err: any) {
      setError('Erreur de connexion à l\'API. Vérifiez que le serveur Django est en cours d\'exécution.');
      console.error('Erreur API:', err);
    } finally {
      setLoading(false);
    }
  };

  // Données pour le graphique par source
  const sourceChartData = stats ? 
    Object.entries(stats.datasets_by_source).map(([name, value]) => ({ name, value })) : 
    [];

  // Couleurs pour les graphiques
  const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884D8'];

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="text-lg text-gray-600">Chargement des données...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded mb-4">
        <strong>Erreur:</strong> {error}
        <button 
          onClick={fetchDashboardData}
          className="ml-4 px-3 py-1 bg-red-600 text-white rounded hover:bg-red-700"
        >
          Réessayer
        </button>
      </div>
    );
  }

  return (
    <div  id="dashboard-content" className="space-y-8">
     <div>
  <h1 className="text-3xl font-bold text-gray-900 mb-2">Tableau de bord OGSL</h1>
  <div className="flex items-center justify-between">
    <p className="text-gray-600">Vue d'ensemble de votre plateforme de données</p>
    <button
      onClick={() => {
        const element = document.getElementById('dashboard-content');
        if (element) {
          PDFExporter.exportElementToPDF(element, {
            title: 'Tableau de Bord OGSL',
            filename: `dashboard-ogsl-${new Date().toISOString().split('T')[0]}.pdf`
          });
        }
      }}
      className="flex items-center px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
    >
      <Download className="h-4 w-4 mr-2" />
      Exporter en PDF
    </button>
  </div>
</div>

      {/* Cartes de statistiques */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white rounded-xl shadow p-6 border border-gray-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Jeux de données</p>
              <p className="text-3xl font-bold text-gray-900 mt-2">
                {stats?.total_datasets || 0}
              </p>
            </div>
            <Database className="h-10 w-10 text-blue-500" />
          </div>
        </div>

        <div className="bg-white rounded-xl shadow p-6 border border-gray-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Ressources</p>
              <p className="text-3xl font-bold text-gray-900 mt-2">
                {stats?.total_resources || 0}
              </p>
            </div>
            <FileText className="h-10 w-10 text-green-500" />
          </div>
        </div>

        <div className="bg-white rounded-xl shadow p-6 border border-gray-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Sources CKAN</p>
              <p className="text-3xl font-bold text-gray-900 mt-2">
                {stats?.total_sources || 0}
              </p>
            </div>
            <Cloud className="h-10 w-10 text-purple-500" />
          </div>
        </div>

        <div className="bg-white rounded-xl shadow p-6 border border-gray-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Tags populaires</p>
              <p className="text-3xl font-bold text-gray-900 mt-2">
                {stats?.top_tags?.length || 0}
              </p>
            </div>
            <TrendingUp className="h-10 w-10 text-orange-500" />
          </div>
        </div>
      </div>

      {/* Graphiques */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Graphique par source */}
        <div className="bg-white rounded-xl shadow p-6 border border-gray-200">
          <h2 className="text-xl font-semibold text-gray-800 mb-6">Datasets par source</h2>
          {sourceChartData.length > 0 ? (
            <div className="h-80">
              <PieChart width={400} height={300}>
  <Pie
    data={sourceChartData}
    cx="50%"
    cy="50%"
    labelLine={false}
    label={({ name, percent }) => 
      `${name}: ${(percent ? (percent * 100).toFixed(0) : '0')}%`
    }
    outerRadius={80}
    fill="#8884d8"
    dataKey="value"
  >
    {sourceChartData.map((entry, index) => (
      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
    ))}
  </Pie>
  <Tooltip 
    formatter={(value, name, props) => [
      value, 
      props.payload.name || name
    ]}
  />
  <Legend />
</PieChart>
            </div>
          ) : (
            <p className="text-gray-500 text-center py-8">Aucune donnée disponible</p>
          )}
        </div>

        {/* Top tags */}
        <div className="bg-white rounded-xl shadow p-6 border border-gray-200">
          <h2 className="text-xl font-semibold text-gray-800 mb-6">Tags les plus populaires</h2>
    <BarChart width={400} height={300} data={stats?.top_tags.slice(0, 10)}>
  <XAxis dataKey="tag" />
  <YAxis />
  <Tooltip />
  <Bar dataKey="count" fill="#8884d8" />
</BarChart>

        </div>
      </div>

      {/* Section rapide d'actions */}
      <div className="bg-white rounded-xl shadow p-6 border border-gray-200">
        <h2 className="text-xl font-semibold text-gray-800 mb-4">Actions rapides</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <a 
            href="/datasets" 
            className="p-4 border border-gray-200 rounded-lg hover:border-blue-500 hover:bg-blue-50 transition-colors"
          >
            <h3 className="font-medium text-gray-900">Voir tous les datasets</h3>
            <p className="text-sm text-gray-600 mt-1">Explorer la collection complète</p>
          </a>
          
          <a 
            href="/statistics" 
            className="p-4 border border-gray-200 rounded-lg hover:border-green-500 hover:bg-green-50 transition-colors"
          >
            <h3 className="font-medium text-gray-900">Analyses détaillées</h3>
            <p className="text-sm text-gray-600 mt-1">Statistiques avancées</p>
          </a>
          
          <a 
            href="http://localhost:8000/admin/" 
            target="_blank"
            className="p-4 border border-gray-200 rounded-lg hover:border-purple-500 hover:bg-purple-50 transition-colors"
          >
            <h3 className="font-medium text-gray-900">Administration</h3>
            <p className="text-sm text-gray-600 mt-1">Gérer dans Django Admin</p>
          </a>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;