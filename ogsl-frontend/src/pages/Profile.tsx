import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { User, Mail, Key, Save, Edit, LogOut, Shield, Calendar, Globe, Database, Settings } from 'lucide-react';

interface UserProfile {
  id: number;
  username: string;
  email: string;
  first_name: string;
  last_name: string;
  is_staff: boolean;
  is_superuser: boolean;
  date_joined: string;
  last_login: string;
}

const Profile: React.FC = () => {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  
  const [formData, setFormData] = useState({
    first_name: '',
    last_name: '',
    email: '',
    current_password: '',
    new_password: '',
    confirm_password: '',
  });

  // Fonction pour récupérer le token
  const getToken = () => {
    return localStorage.getItem('access_token');
  };

  // Fonction pour configurer les headers avec le token
  const getAuthHeaders = () => {
    const token = getToken();
    return {
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      }
    };
  };

  useEffect(() => {
    fetchProfile();
  }, []);

  useEffect(() => {
    if (profile) {
      setFormData({
        first_name: profile.first_name || '',
        last_name: profile.last_name || '',
        email: profile.email || '',
        current_password: '',
        new_password: '',
        confirm_password: '',
      });
    }
  }, [profile]);

  const fetchProfile = async () => {
    try {
      const response = await axios.get(
        'http://localhost:8000/api/v1/users/me/',
        getAuthHeaders()
      );
      
      setProfile(response.data);
      
    } catch (error: any) {
      console.error('Erreur lors du chargement du profil:', error);
      
      // Si erreur 401 (non autorisé), rediriger vers login
      if (error.response?.status === 401) {
        setMessage({
          type: 'error',
          text: 'Session expirée. Veuillez vous reconnecter.'
        });
        setTimeout(() => {
          window.location.href = '/login';
        }, 2000);
      } else {
        setMessage({
          type: 'error',
          text: 'Impossible de charger le profil. Vérifiez votre connexion.'
        });
      }
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMessage(null);

    try {
      // Validation des données
      if (formData.new_password && formData.new_password !== formData.confirm_password) {
        throw new Error('Les mots de passe ne correspondent pas');
      }

      // Préparer les données pour l'API
      const updateData: any = {};
      
      // Ajouter seulement les champs qui ont changé
      if (formData.first_name !== profile?.first_name) {
        updateData.first_name = formData.first_name;
      }
      if (formData.last_name !== profile?.last_name) {
        updateData.last_name = formData.last_name;
      }
      if (formData.email !== profile?.email) {
        updateData.email = formData.email;
      }

      // Si mot de passe à changer
      if (formData.new_password) {
        updateData.current_password = formData.current_password;
        updateData.new_password = formData.new_password;
      }

      // Vérifier s'il y a des changements
      if (Object.keys(updateData).length === 0) {
        throw new Error('Aucune modification détectée');
      }

      // Appel API pour mettre à jour le profil
      const response = await axios.patch(
        'http://localhost:8000/api/v1/users/me/',
        updateData,
        getAuthHeaders()
      );

      // Mettre à jour le profil avec la réponse
      setProfile(response.data);
      setIsEditing(false);
      
      setMessage({
        type: 'success',
        text: 'Profil mis à jour avec succès !'
      });

      // Réinitialiser les champs de mot de passe
      setFormData(prev => ({
        ...prev,
        current_password: '',
        new_password: '',
        confirm_password: '',
      }));

    } catch (error: any) {
      console.error('Erreur lors de la mise à jour:', error);
      
      let errorMessage = 'Erreur lors de la mise à jour';
      
      if (error.response?.data) {
        // Gérer les erreurs de l'API Django
        if (error.response.data.current_password) {
          errorMessage = 'Mot de passe actuel incorrect';
        } else if (error.response.data.email) {
          errorMessage = `Email: ${error.response.data.email[0]}`;
        } else if (error.response.data.new_password) {
          errorMessage = `Mot de passe: ${error.response.data.new_password[0]}`;
        } else if (error.response.data.detail) {
          errorMessage = error.response.data.detail;
        }
      } else if (error.message) {
        errorMessage = error.message;
      }
      
      setMessage({
        type: 'error',
        text: errorMessage
      });
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('access_token');
    localStorage.removeItem('refresh_token');
    window.location.href = '/login';
  };

  const formatDate = (dateString: string) => {
    if (!dateString) return 'Non disponible';
    return new Date(dateString).toLocaleDateString('fr-FR', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-96">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-lg text-gray-600">Chargement du profil...</p>
        </div>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="text-center py-12">
        <div className="text-red-600 text-xl mb-4">❌ Impossible de charger le profil</div>
        <button
          onClick={fetchProfile}
          className="mt-4 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium"
        >
          Réessayer
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      {/* En-tête */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Profil Utilisateur</h1>
        <p className="text-gray-600 mt-2">Gérez vos informations personnelles et vos préférences</p>
      </div>

      {/* Message de notification */}
      {message && (
        <div className={`mb-6 p-4 rounded-lg flex items-center justify-between ${
          message.type === 'success' 
            ? 'bg-green-50 text-green-800 border border-green-200' 
            : 'bg-red-50 text-red-800 border border-red-200'
        }`}>
          <span>{message.text}</span>
          <button 
            onClick={() => setMessage(null)}
            className="ml-4 text-sm hover:opacity-75"
          >
            ✕
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Colonne de gauche - Carte profil */}
        <div className="space-y-6">
          {/* Carte utilisateur */}
          <div className="bg-white rounded-xl shadow-lg border border-gray-200 p-6">
            <div className="text-center">
              <div className="w-32 h-32 bg-gradient-to-br from-blue-100 to-purple-100 rounded-full flex items-center justify-center mx-auto mb-6">
                <User className="h-16 w-16 text-blue-600" />
              </div>
              
              <h2 className="text-2xl font-bold text-gray-900">
                {profile.first_name || profile.last_name 
                  ? `${profile.first_name} ${profile.last_name}`.trim()
                  : profile.username
                }
              </h2>
              <p className="text-gray-600 mt-1">{profile.email}</p>
              
              <div className="mt-4 space-y-2">
                <span className={`inline-flex items-center px-4 py-2 rounded-full text-sm font-medium ${
                  profile.is_staff 
                    ? 'bg-purple-100 text-purple-800' 
                    : 'bg-blue-100 text-blue-800'
                }`}>
                  <Shield className="h-4 w-4 mr-2" />
                  {profile.is_staff ? 'Administrateur' : 'Utilisateur'}
                </span>
                
                {profile.is_superuser && (
                  <span className="inline-flex items-center px-4 py-2 rounded-full text-sm font-medium bg-yellow-100 text-yellow-800">
                    Super Utilisateur
                  </span>
                )}
              </div>
            </div>

            <div className="mt-8 pt-8 border-t border-gray-200">
              <div className="space-y-4">
                <div className="flex items-center text-gray-600">
                  <Calendar className="h-5 w-5 mr-3 flex-shrink-0" />
                  <div>
                    <p className="text-sm">Membre depuis</p>
                    <p className="font-medium">{formatDate(profile.date_joined)}</p>
                  </div>
                </div>
                
                <div className="flex items-center text-gray-600">
                  <Globe className="h-5 w-5 mr-3 flex-shrink-0" />
                  <div>
                    <p className="text-sm">Dernière connexion</p>
                    <p className="font-medium">{formatDate(profile.last_login)}</p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Actions rapides */}
          <div className="bg-white rounded-xl shadow-lg border border-gray-200 p-6">
            <h3 className="text-lg font-semibold text-gray-800 mb-4">Actions rapides</h3>
            <div className="space-y-3">
              <button
                onClick={() => window.open('http://localhost:8000/admin/', '_blank')}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg hover:bg-gray-50 text-left flex items-center transition-colors"
              >
                <Settings className="h-5 w-5 mr-3 text-gray-500" />
                <div>
                  <p className="font-medium text-gray-900">Panel d'administration</p>
                  <p className="text-sm text-gray-600">Accéder à Django Admin</p>
                </div>
              </button>
              
              <button
                onClick={() => window.open('http://localhost:8000/api/docs/', '_blank')}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg hover:bg-gray-50 text-left flex items-center transition-colors"
              >
                <Database className="h-5 w-5 mr-3 text-gray-500" />
                <div>
                  <p className="font-medium text-gray-900">Documentation API</p>
                  <p className="text-sm text-gray-600">Swagger/OpenAPI</p>
                </div>
              </button>
              
              <button
                onClick={handleLogout}
                className="w-full px-4 py-3 border border-red-300 bg-red-50 text-red-700 rounded-lg hover:bg-red-100 text-left flex items-center transition-colors"
              >
                <LogOut className="h-5 w-5 mr-3" />
                <div>
                  <p className="font-medium">Déconnexion</p>
                  <p className="text-sm">Quitter la session</p>
                </div>
              </button>
            </div>
          </div>
        </div>

        {/* Colonne de droite - Formulaire */}
        <div className="lg:col-span-2">
          <div className="bg-white rounded-xl shadow-lg border border-gray-200 p-6">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-semibold text-gray-800 flex items-center">
                <User className="h-5 w-5 mr-2" />
                Informations personnelles
              </h2>
              <button
                onClick={() => setIsEditing(!isEditing)}
                className="flex items-center px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
              >
                <Edit className="h-4 w-4 mr-2" />
                {isEditing ? 'Annuler' : 'Modifier'}
              </button>
            </div>

            <form onSubmit={handleSaveProfile} className="space-y-6">
              {/* Nom et Prénom */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Prénom
                  </label>
                  <input
                    type="text"
                    name="first_name"
                    value={formData.first_name}
                    onChange={handleInputChange}
                    disabled={!isEditing}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 disabled:bg-gray-100 disabled:text-gray-500"
                    placeholder={profile.first_name ? undefined : "Non renseigné"}
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Nom
                  </label>
                  <input
                    type="text"
                    name="last_name"
                    value={formData.last_name}
                    onChange={handleInputChange}
                    disabled={!isEditing}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 disabled:bg-gray-100 disabled:text-gray-500"
                    placeholder={profile.last_name ? undefined : "Non renseigné"}
                  />
                </div>
              </div>

              {/* Email */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2 flex items-center">
                  <Mail className="h-4 w-4 mr-1" />
                  Adresse email
                </label>
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleInputChange}
                  disabled={!isEditing}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 disabled:bg-gray-100 disabled:text-gray-500"
                />
              </div>

              {/* Section mot de passe (seulement en mode édition) */}
              {isEditing && (
                <div className="space-y-6 pt-6 border-t border-gray-200">
                  <h3 className="text-lg font-medium text-gray-800 flex items-center">
                    <Key className="h-5 w-5 mr-2" />
                    Changer le mot de passe
                  </h3>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Mot de passe actuel
                      <span className="text-gray-500 text-sm ml-2">(requis pour tout changement)</span>
                    </label>
                    <input
                      type="password"
                      name="current_password"
                      value={formData.current_password}
                      onChange={handleInputChange}
                      placeholder="Entrez votre mot de passe actuel"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Nouveau mot de passe
                      </label>
                      <input
                        type="password"
                        name="new_password"
                        value={formData.new_password}
                        onChange={handleInputChange}
                        placeholder="Minimum 8 caractères"
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Confirmer le mot de passe
                      </label>
                      <input
                        type="password"
                        name="confirm_password"
                        value={formData.confirm_password}
                        onChange={handleInputChange}
                        placeholder="Confirmez le nouveau mot de passe"
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Bouton de soumission */}
              {isEditing && (
                <div className="pt-6 border-t border-gray-200">
                  <button
                    type="submit"
                    disabled={saving}
                    className="flex items-center justify-center w-full px-4 py-3 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-lg hover:from-blue-700 hover:to-purple-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-md hover:shadow-lg"
                  >
                    <Save className="h-5 w-5 mr-2" />
                    {saving ? 'Enregistrement en cours...' : 'Enregistrer les modifications'}
                  </button>
                </div>
              )}
            </form>
          </div>

          {/* Informations système */}
          <div className="mt-8 bg-white rounded-xl shadow-lg border border-gray-200 p-6">
            <h2 className="text-xl font-semibold text-gray-800 mb-6">
              Informations système
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              <div className="bg-gray-50 p-4 rounded-lg">
                <p className="text-sm text-gray-600">ID Utilisateur</p>
                <p className="font-mono text-sm font-medium text-gray-900">{profile.id}</p>
              </div>
              
              <div className="bg-gray-50 p-4 rounded-lg">
                <p className="text-sm text-gray-600">Nom d'utilisateur</p>
                <p className="font-medium text-gray-900">{profile.username}</p>
              </div>
              
              <div className="bg-gray-50 p-4 rounded-lg">
                <p className="text-sm text-gray-600">Statut</p>
                <p className="font-medium space-y-1">
                  <span className={`inline-block px-3 py-1 rounded-full text-sm ${
                    profile.is_staff 
                      ? 'bg-purple-100 text-purple-800' 
                      : 'bg-green-100 text-green-800'
                  }`}>
                    {profile.is_staff ? 'Administrateur' : 'Utilisateur'}
                  </span>
                  {profile.is_superuser && (
                    <span className="inline-block ml-2 px-3 py-1 rounded-full text-sm bg-yellow-100 text-yellow-800">
                      Superuser
                    </span>
                  )}
                </p>
              </div>
            </div>
          </div>

          {/* Note d'information */}
          <div className="mt-8 bg-blue-50 border border-blue-200 rounded-xl p-6">
            <h3 className="text-lg font-semibold text-blue-900 mb-2">
              📝 Informations importantes
            </h3>
            <ul className="text-blue-800 text-sm space-y-2">
              <li className="flex items-start">
                <span className="mr-2">•</span>
                <span>Les modifications prennent effet immédiatement</span>
              </li>
              <li className="flex items-start">
                <span className="mr-2">•</span>
                <span>Pour changer votre mot de passe, vous devez connaître le mot de passe actuel</span>
              </li>
              <li className="flex items-start">
                <span className="mr-2">•</span>
                <span>En cas de problème, contactez l'administrateur système</span>
              </li>
              <li className="flex items-start">
                <span className="mr-2">•</span>
                <span>Votre adresse email est utilisée pour les notifications importantes</span>
              </li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Profile;