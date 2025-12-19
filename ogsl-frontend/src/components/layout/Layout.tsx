import React from 'react';
import { Outlet, Link } from 'react-router-dom';

const Layout: React.FC = () => {
  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-white shadow-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex items-center">
              <h1 className="text-xl font-bold text-gray-800">OGSL Platform</h1>
            </div>
            <div className="flex items-center space-x-4">
              <Link to="/" className="text-gray-700 hover:text-primary-600 px-3 py-2 rounded-md">Dashboard</Link>
              <Link to="/datasets" className="text-gray-700 hover:text-primary-600 px-3 py-2 rounded-md">Datasets</Link>
              <Link to="/statistics" className="text-gray-700 hover:text-primary-600 px-3 py-2 rounded-md">Statistiques</Link>
              <Link to="/profile" className="text-gray-700 hover:text-primary-600 px-3 py-2 rounded-md">Profil</Link>
            </div>
          </div>
        </div>
      </nav>
      <main className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
        <Outlet />
      </main>
    </div>
  );
};

export default Layout;