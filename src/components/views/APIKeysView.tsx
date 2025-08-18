'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { 
  Download,
  Plus,
  AlertCircle,
  Loader2,
  Copy,
  Trash2,
  EyeOff,
  Eye,
  X,
  Shield
} from 'lucide-react';

// Interfaces TypeScript
interface APIKey {
  key_id: string;
  user_id: string;
  store_id: string;
  description: string;
  permissions: string[];
  created_at: string;
  last_used?: string;
  is_active: boolean;
  usage_count: number;
  preview: string;
  full_key?: string;
  rate_limit?: {
    requests_per_day: number;
    requests_per_minute: number;
    requests_per_month: number;
  };
  expires_at?: string;
}

interface NewAPIKeyData {
  user_id: string;
  store_id: string;
  description: string;
  permissions: string[];
  rate_limit: {
    requests_per_day: number;
    requests_per_minute: number;
    requests_per_month: number;
  };
  expires_in_days?: number;
}

interface NotificationMessage {
  id: string;
  text: string;
  type: 'success' | 'error' | 'info';
  timestamp: number;
}

// Props que recibirá del componente padre
interface APIKeysViewProps {
  addNotification: (text: string, type: 'success' | 'error' | 'info') => void;
}

// Permisos disponibles
const AVAILABLE_PERMISSIONS = [
  'orders:create', 'orders:read', 'orders:update', 'orders:delete',
  'customers:create', 'customers:read', 'customers:update', 'customers:delete',
  'products:read', 'products:create', 'products:update',
  'inventory:read', 'inventory:update',
  'analytics:read', 'reports:read'
];

const APIKeysView: React.FC<APIKeysViewProps> = ({ addNotification }) => {
  // Estados
  const [apiKeys, setApiKeys] = useState<APIKey[]>([]);
  const [loading, setLoading] = useState(false);
  const [visibleKeys, setVisibleKeys] = useState<Set<string>>(new Set());
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [isCreatingKey, setIsCreatingKey] = useState(false);
  const [newAPIKey, setNewAPIKey] = useState<string>('');
  const [newAPIKeyDetails, setNewAPIKeyDetails] = useState<any>(null);
  
  // Estados del formulario - separados para mejor control
  const [userId, setUserId] = useState('user_123');
  const [storeId, setStoreId] = useState('chicos_ole');
  const [description, setDescription] = useState('');
  const [selectedPermissions, setSelectedPermissions] = useState<string[]>([]);
  const [requestsPerDay, setRequestsPerDay] = useState(1000);
  const [expiresInDays, setExpiresInDays] = useState<number | undefined>(undefined);

  // Configuración de la API
  const API_BASE_URL = 'https://bt0uhaicmc.execute-api.us-east-1.amazonaws.com/dev/admin/auth';

  // Cargar API Keys
  const loadAPIKeys = async () => {
    setLoading(true);
    try {
      const response = await fetch(`${API_BASE_URL}/all-keys?store_id=chicos_ole&page=1&limit=50`);
      const data = await response.json();
      
      setApiKeys(data.keys || []);
    } catch (error: any) {
      console.error('Error loading API keys:', error);
      addNotification('Error cargando las API keys: ' + error.message, 'error');
      
      // Datos de ejemplo para demostración si falla la API
      const mockData: APIKey[] = [
        {
          key_id: 'abc123',
          user_id: 'vendedor_01',
          store_id: 'tienda_centro_001',
          description: 'API key para sistema de ventas',
          permissions: ['orders:create', 'orders:read', 'customers:read'],
          created_at: new Date(Date.now() - 86400000).toISOString(),
          last_used: new Date(Date.now() - 3600000).toISOString(),
          is_active: true,
          usage_count: 247,
          preview: 'sk-proj-abc123...3wA'
        }
      ];
      setApiKeys(mockData);
    } finally {
      setLoading(false);
    }
  };

  // Crear nueva API Key
  const createAPIKey = async () => {
    if (isCreatingKey) return;
    
    if (!description.trim()) {
      addNotification('La descripción es requerida', 'error');
      return;
    }
    
    if (selectedPermissions.length === 0) {
      addNotification('Selecciona al menos un permiso', 'error');
      return;
    }
    
    const formData = {
      user_id: userId,
      store_id: storeId,
      description: description,
      permissions: selectedPermissions,
      rate_limit: {
        requests_per_day: requestsPerDay,
        requests_per_minute: 60,
        requests_per_month: requestsPerDay * 30
      },
      expires_in_days: expiresInDays
    };
    
    setIsCreatingKey(true);
    
    try {
      const response = await fetch(`${API_BASE_URL}/generate-token`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || `HTTP ${response.status}: ${response.statusText}`);
      }

      const result = await response.json();
      
      setNewAPIKey(result.api_key);
      setNewAPIKeyDetails(result);
      setShowCreateModal(false);
      setShowSuccessModal(true);
      
      addNotification('API Key creada exitosamente', 'success');
      
    } catch (error: any) {
      console.error('Error creating API key:', error);
      addNotification('Error al crear la API key: ' + error.message, 'error');
    } finally {
      setIsCreatingKey(false);
    }
  };

  // Eliminar API Key
  const deleteAPIKey = async (keyId: string) => {
    if (!confirm('¿Estás seguro de que quieres eliminar esta API key? Esta acción no se puede deshacer.')) {
      return;
    }

    try {
      const response = await fetch(`${API_BASE_URL}/revoke-key`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ key_id: keyId })
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Error al eliminar la API key');
      }

      setApiKeys(prev => prev.filter(key => key.key_id !== keyId));
      addNotification('API Key eliminada exitosamente', 'success');
      
    } catch (error: any) {
      console.error('Error deleting API key:', error);
      addNotification('Error al eliminar la API key: ' + error.message, 'error');
    }
  };

  // Toggle visibilidad de clave
  const toggleKeyVisibility = (keyId: string) => {
    setVisibleKeys(prev => {
      const newSet = new Set(prev);
      if (newSet.has(keyId)) {
        newSet.delete(keyId);
      } else {
        newSet.add(keyId);
      }
      return newSet;
    });
  };

  // Copiar al portapapeles
  const copyToClipboard = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      addNotification('Copiado al portapapeles', 'success');
    } catch (error) {
      console.error('Error copying to clipboard:', error);
      addNotification('Error al copiar', 'error');
    }
  };

  // Formatear fecha
  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffTime = now.getTime() - date.getTime();
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
    
    if (diffDays === 0) {
      return 'Hoy';
    } else if (diffDays === 1) {
      return 'Ayer';
    } else if (diffDays < 30) {
      return `${diffDays} días atrás`;
    } else {
      return date.toLocaleDateString('es-ES', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
      });
    }
  };

  // Limpiar formulario
  const clearForm = () => {
    setUserId('user_123');
    setStoreId('chicos_ole');
    setDescription('');
    setSelectedPermissions([]);
    setRequestsPerDay(1000);
    setExpiresInDays(undefined);
  };

  // Efecto para cargar datos
  useEffect(() => {
    loadAPIKeys();
  }, []);

  // Modal de crear API Key
  const CreateModal: React.FC = () => {
    if (!showCreateModal) return null;

    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
        <div className="bg-white rounded-md max-w-2xl w-full max-h-[90vh] overflow-y-auto relative">
          {/* Loading overlay */}
          {isCreatingKey && (
            <div className="absolute inset-0 bg-white bg-opacity-90 flex items-center justify-center z-10 rounded-md">
              <div className="text-center">
                <Loader2 className="animate-spin mb-2" size={24} />
                <p className="text-gray-600">Creando API Key...</p>
              </div>
            </div>
          )}

          <div className="flex items-center justify-between p-4 border-b border-gray-200">
            <h2 className="text-lg font-semibold">Crear nueva API Key</h2>
            <button 
              onClick={() => setShowCreateModal(false)}
              disabled={isCreatingKey}
            >
              <X size={16} />
            </button>
          </div>
          
          <div className="p-4 space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">ID de Usuario *</label>
                <input
                  type="text"
                  value={userId}
                  onChange={(e) => setUserId(e.target.value)}
                  className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm"
                  disabled={isCreatingKey}
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">ID de Tienda *</label>
                <input
                  type="text"
                  value={storeId}
                  onChange={(e) => setStoreId(e.target.value)}
                  className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm"
                  disabled={isCreatingKey}
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Descripción *</label>
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Ej: API key para sistema de ventas"
                className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm"
                disabled={isCreatingKey}
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Permisos</label>
              <div className="grid grid-cols-2 gap-2 max-h-40 overflow-y-auto">
                {AVAILABLE_PERMISSIONS.map((permission) => (
                  <label key={permission} className="flex items-center space-x-2 p-2 border border-gray-200 rounded text-sm">
                    <input
                      type="checkbox"
                      checked={selectedPermissions.includes(permission)}
                      onChange={(e) => {
                        if (e.target.checked) {
                          setSelectedPermissions(prev => [...prev, permission]);
                        } else {
                          setSelectedPermissions(prev => prev.filter(p => p !== permission));
                        }
                      }}
                      disabled={isCreatingKey}
                    />
                    <span>{permission}</span>
                  </label>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Requests por día</label>
                <input
                  type="number"
                  value={requestsPerDay}
                  onChange={(e) => setRequestsPerDay(parseInt(e.target.value) || 1000)}
                  className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm"
                  disabled={isCreatingKey}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Expira en (días)</label>
                <input
                  type="number"
                  value={expiresInDays || ''}
                  onChange={(e) => setExpiresInDays(e.target.value ? parseInt(e.target.value) : undefined)}
                  placeholder="Opcional"
                  className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm"
                  disabled={isCreatingKey}
                />
              </div>
            </div>

            <button
              onClick={createAPIKey}
              disabled={isCreatingKey}
              className="w-full bg-blue-600 text-white py-2 px-4 rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
            >
              {isCreatingKey ? (
                <>
                  <Loader2 className="animate-spin mr-2" size={16} />
                  Creando...
                </>
              ) : (
                'Crear API Key'
              )}
            </button>
          </div>
        </div>
      </div>
    );
  };

  // Modal de éxito
  const SuccessModal: React.FC = () => {
    if (!showSuccessModal) return null;

    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
        <div className="bg-white rounded-md max-w-2xl w-full max-h-[90vh] overflow-y-auto">
          <div className="flex items-center justify-between p-4 border-b border-gray-200">
            <h2 className="text-lg font-semibold">API Key creada exitosamente</h2>
            <button onClick={() => {
              setShowSuccessModal(false);
              loadAPIKeys();
            }}>
              <X size={16} />
            </button>
          </div>
          
          <div className="p-4 space-y-4">
            <div className="bg-yellow-50 border border-yellow-200 rounded-md p-3">
              <div className="flex items-start space-x-2">
                <AlertCircle size={16} className="text-yellow-600 mt-0.5" />
                <div>
                  <span className="font-medium text-yellow-800 text-sm">⚠️ Importante:</span>
                  <span className="text-yellow-700 text-sm ml-1">
                    Esta es la única vez que podrás ver esta clave completa. Guárdala en un lugar seguro.
                  </span>
                </div>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Tu nueva API Key:</label>
              <div className="flex space-x-2">
                <input
                  type="text"
                  value={newAPIKey}
                  readOnly
                  className="flex-1 border border-gray-300 rounded-md px-3 py-2 text-sm font-mono bg-gray-50"
                />
                <button
                  onClick={() => copyToClipboard(newAPIKey)}
                  className="px-3 py-2 border border-gray-300 rounded-md hover:bg-gray-50"
                >
                  <Copy size={16} />
                </button>
              </div>
            </div>

            {newAPIKeyDetails && (
              <div className="bg-gray-50 border border-gray-200 rounded-md p-3">
                <h4 className="font-medium mb-2 text-sm">Detalles de la API Key:</h4>
                <div className="space-y-1 text-xs">
                  <p><strong>Usuario:</strong> {newAPIKeyDetails.user_id}</p>
                  <p><strong>Tienda:</strong> {newAPIKeyDetails.store_id}</p>
                  <p><strong>Descripción:</strong> {newAPIKeyDetails.description}</p>
                  <p><strong>Permisos:</strong> {newAPIKeyDetails.permissions?.granted?.join(', ')}</p>
                  <p><strong>Límite diario:</strong> {newAPIKeyDetails.rate_limit?.requests_per_day} requests</p>
                  {newAPIKeyDetails.expires_at && (
                    <p><strong>Expira:</strong> {formatDate(newAPIKeyDetails.expires_at)}</p>
                  )}
                </div>
              </div>
            )}

            <button
              onClick={() => {
                setShowSuccessModal(false);
                loadAPIKeys();
              }}
              className="w-full bg-blue-600 text-white py-2 px-4 rounded-md hover:bg-blue-700"
            >
              Entendido
            </button>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="flex-1 bg-gray-50 rounded-xl">
      {/* Header del módulo */}
      <div className="bg-white border-gray-200 px-4 py-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <h1 className="text-lg font-semibold">API Keys</h1>
          </div>
          
          <div className="flex items-center space-x-2">
            <button 
              onClick={() => {}}
              className="flex items-center space-x-1 px-3 py-1.5 text-xs border border-gray-300 rounded-md hover:bg-gray-50"
              disabled={loading}
            >
              <Download size={12} />
              <span>Exportar</span>
            </button>
            
            <button 
              className="flex items-center space-x-1 px-3 py-1.5 text-xs bg-blue-600 text-white rounded-md hover:bg-blue-700"
              onClick={() => {
                clearForm();
                setShowCreateModal(true);
              }}
              disabled={loading}
            >
              <Plus size={12} />
              <span>Crear nueva clave secreta</span>
            </button>
          </div>
        </div>
      </div>
      <div className="bg-white border-gray-200 px-4 py-3">
            
            <span className="text-xs text-gray-600">
              Tienes permisos para ver y gestionar todas las API keys de esta organización.
            </span>
      </div>
      {/* Warning */}
      <div className="mx-4 mt-4 p-3 bg-yellow-50 border border-yellow-200 rounded-md">
        <div className="flex items-start space-x-2">
          <AlertCircle size={16} className="text-yellow-600 mt-0.5" />
          <div>
            <span className="font-medium text-yellow-800 text-xs">⚠️ Importante:</span>
            <span className="text-yellow-700 text-xs ml-1">
              No compartas tu API key con otros ni la expongas en el navegador u otro código del lado del cliente. 
              Para proteger la seguridad de tu cuenta, el sistema puede deshabilitar automáticamente cualquier API key que se haya filtrado públicamente.
            </span>
          </div>
        </div>
      </div>

      {/* Contenido principal */}
      <div className="p-4">
        {loading ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="animate-spin" size={24} />
            <span className="ml-2 text-gray-600">Cargando API keys...</span>
          </div>
        ) : apiKeys.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            <Shield size={48} className="mx-auto mb-4 text-gray-300" />
            <p className="text-sm">No tienes API keys creadas.</p>
            <p className="text-xs">Haz clic en "Crear nueva clave secreta" para comenzar.</p>
          </div>
        ) : (
          <div className="bg-white rounded-md border border-gray-200 overflow-hidden">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Nombre</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Clave Secreta</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Tienda</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Creado</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Último Uso</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Estado</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Permisos</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Acciones</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {apiKeys.map((apiKey) => (
                  <tr key={apiKey.key_id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 text-xs">
                      <div className="font-medium text-gray-900">{apiKey.description}</div>
                    </td>
                    <td className="px-4 py-3 text-xs font-mono">
                      <span className={visibleKeys.has(apiKey.key_id) ? 'text-gray-900 bg-gray-100 px-1 py-0.5 rounded' : 'text-gray-400'}>
                        {visibleKeys.has(apiKey.key_id) ? (apiKey.full_key || apiKey.preview) : apiKey.preview}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs text-gray-500">{apiKey.store_id}</td>
                    <td className="px-4 py-3 text-xs text-gray-500">{formatDate(apiKey.created_at)}</td>
                    <td className="px-4 py-3 text-xs text-gray-500">{apiKey.last_used ? formatDate(apiKey.last_used) : 'Nunca'}</td>
                    <td className="px-4 py-3 text-xs">
                      <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                        apiKey.is_active ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                      }`}>
                        {apiKey.is_active ? 'Activa' : 'Inactiva'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs text-gray-500">
                      {apiKey.permissions.slice(0, 2).join(', ')}
                      {apiKey.permissions.length > 2 && ` +${apiKey.permissions.length - 2}`}
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <div className="flex items-center space-x-1">
                        <button
                          onClick={() => toggleKeyVisibility(apiKey.key_id)}
                          className="p-1 text-gray-400 hover:text-gray-600"
                          title="Ver/Ocultar key"
                        >
                          {visibleKeys.has(apiKey.key_id) ? <EyeOff size={14} /> : <Eye size={14} />}
                        </button>
                        <button
                          onClick={() => copyToClipboard(apiKey.full_key || apiKey.preview)}
                          className="p-1 text-gray-400 hover:text-gray-600"
                          title="Copiar"
                        >
                          <Copy size={14} />
                        </button>
                        <button
                          onClick={() => deleteAPIKey(apiKey.key_id)}
                          className="p-1 text-red-400 hover:text-red-600"
                          title="Eliminar"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modales */}
      <CreateModal />
      <SuccessModal />
    </div>
  );
};

export default APIKeysView;