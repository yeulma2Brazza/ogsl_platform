import React, { useEffect, useState } from 'react';
import axios from 'axios';

const TestAPI: React.FC = () => {
  const [data, setData] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // Teste la connexion à l'API REST
    axios.get('http://localhost:8000/api/v1/datasets/')
      .then(response => {
        setData(response.data);
      })
      .catch(err => {
        setError(err.message);
      });
  }, []);

  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold mb-4">Test de connexion API</h1>
      
      <div className="space-y-4">
        <div className="p-4 bg-gray-100 rounded">
          <strong>Backend URL:</strong> http://localhost:8000
        </div>
        
        {error && (
          <div className="p-4 bg-red-100 text-red-800 rounded">
            <strong>Erreur:</strong> {error}
            <p className="mt-2">Vérifie que ton serveur Django est en cours d'exécution.</p>
          </div>
        )}
        
        {data && (
          <div className="p-4 bg-green-100 text-green-800 rounded">
            <strong>Connexion réussie!</strong>
            <pre className="mt-2 text-sm">{JSON.stringify(data, null, 2)}</pre>
          </div>
        )}
        
        <div className="p-4 bg-blue-100 text-blue-800 rounded">
          <h3 className="font-bold mb-2">Pour tester manuellement :</h3>
          <ul className="list-disc pl-5">
            <li><a href="http://localhost:8000/api/v1/datasets/" target="_blank" className="underline">API Datasets</a></li>
            <li><a href="http://localhost:8000/graphql/" target="_blank" className="underline">GraphQL Playground</a></li>
            <li><a href="http://localhost:8000/api/docs/" target="_blank" className="underline">Documentation API (Swagger)</a></li>
          </ul>
        </div>
      </div>
    </div>
  );
};

export default TestAPI;