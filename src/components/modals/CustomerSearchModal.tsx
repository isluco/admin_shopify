// components/modals/CustomerSearchModal.tsx
'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Search, X, User, Plus, Check, MapPin, Phone, Mail } from 'lucide-react';
import { customersAPI, customerHelpers, type Customer } from '@/lib/apiCustomers';

interface CustomerSearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectCustomer: (customer: Customer) => void;
  onCreateCustomer: (customerData: {
    email: string;
    first_name: string;
    last_name: string;
    phone?: string;
  }) => void;
  addNotification: (text: string, type: 'success' | 'error' | 'info') => void;
}

interface NewCustomerForm {
  email: string;
  first_name: string;
  last_name: string;
  phone: string;
}

const CustomerSearchModal: React.FC<CustomerSearchModalProps> = ({
  isOpen,
  onClose,
  onSelectCustomer,
  onCreateCustomer,
  addNotification
}) => {
  // Estados
  const [searchQuery, setSearchQuery] = useState('');
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [selectedCustomerId, setSelectedCustomerId] = useState<number | null>(null);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [createFormData, setCreateFormData] = useState<NewCustomerForm>({
    email: '',
    first_name: '',
    last_name: '',
    phone: ''
  });
  const [isCreating, setIsCreating] = useState(false);

  // Búsqueda de clientes con debounce
  const searchCustomers = useCallback(async (query: string) => {
    if (!query.trim()) {
      setCustomers([]);
      return;
    }

    setIsSearching(true);
    try {
      const results = await customersAPI.getCustomerSuggestions(query);
      setCustomers(results);
    } catch (error) {
      console.error('Error searching customers:', error);
      addNotification('Error al buscar clientes', 'error');
      setCustomers([]);
    } finally {
      setIsSearching(false);
    }
  }, [addNotification]);

  // Efecto para búsqueda con debounce
  useEffect(() => {
    const timer = setTimeout(() => {
      searchCustomers(searchQuery);
    }, 300);

    return () => clearTimeout(timer);
  }, [searchQuery, searchCustomers]);

  // Seleccionar cliente
  const handleSelectCustomer = useCallback((customer: Customer) => {
    setSelectedCustomerId(customer.id);
    onSelectCustomer(customer);
    onClose();
  }, [onSelectCustomer, onClose]);

  // Manejar formulario de nuevo cliente
  const handleCreateCustomer = useCallback(async () => {
    if (!createFormData.email || !createFormData.first_name || !createFormData.last_name) {
      addNotification('Por favor completa todos los campos requeridos', 'error');
      return;
    }

    setIsCreating(true);
    try {
      onCreateCustomer(createFormData);
      setShowCreateForm(false);
      setCreateFormData({
        email: '',
        first_name: '',
        last_name: '',
        phone: ''
      });
      onClose();
    } catch (error) {
      console.error('Error creating customer:', error);
      addNotification('Error al crear cliente', 'error');
    } finally {
      setIsCreating(false);
    }
  }, [createFormData, onCreateCustomer, onClose, addNotification]);

  // Reset al cerrar
  const handleClose = useCallback(() => {
    setSearchQuery('');
    setCustomers([]);
    setSelectedCustomerId(null);
    setShowCreateForm(false);
    setCreateFormData({
      email: '',
      first_name: '',
      last_name: '',
      phone: ''
    });
    onClose();
  }, [onClose]);

  // Auto-llenar formulario si hay coincidencia de email
  useEffect(() => {
    if (searchQuery.includes('@') && !customers.length && !isSearching) {
      setCreateFormData(prev => ({
        ...prev,
        email: searchQuery
      }));
    }
  }, [searchQuery, customers.length, isSearching]);

  // Detectar Enter para buscar
  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && customers.length > 0) {
      handleSelectCustomer(customers[0]);
    }
  }, [customers, handleSelectCustomer]);

  // Formatear dirección
  const formatAddress = useCallback((customer: Customer) => {
    const address = customerHelpers.getDefaultAddress(customer);
    if (!address) return null;
    
    const parts = [];
    if (address.city) parts.push(address.city);
    if (address.province) parts.push(address.province);
    if (address.country) parts.push(address.country);
    
    return parts.join(', ');
  }, []);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-2xl mx-4 max-h-[90vh] flex flex-col">
        
        {/* Header */}
        <div className="flex items-center justify-between p-2 border-b border-gray-200">
          <h2 className="text-sm font-semibold text-gray-900">
            {showCreateForm ? 'Crear nuevo cliente' : 'Buscar clientes'}
          </h2>
          <button
            onClick={handleClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
          >
            <X size={24} />
          </button>
        </div>

        {!showCreateForm ? (
          // Búsqueda de clientes
          <>
            {/* Barra de búsqueda */}
            <div className="p-2 border-b border-gray-200">
              <div className="relative">
                <Search size={20} className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  placeholder="Buscar por nombre, email o teléfono..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyDown={handleKeyDown}
                  className="w-full pl-10 pr-4 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  autoFocus
                />
              </div>
            </div>

            {/* Resultados */}
            <div className="flex-1 overflow-y-auto">
              {isSearching ? (
                <div className="flex items-center justify-center py-12">
                  <div className="flex items-center space-x-2 text-gray-500">
                    <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-blue-500"></div>
                    <span>Buscando clientes...</span>
                  </div>
                </div>
              ) : searchQuery && customers.length === 0 ? (
                <div className="p-2">
                  <div className="text-center py-8">
                    <User size={48} className="mx-auto text-gray-300 mb-4" />
                    <h3 className="text-sm font-medium text-gray-900 mb-2">
                      No se encontraron clientes
                    </h3>
                    <p className="text-gray-500 mb-4">
                      No hay clientes que coincidan con "{searchQuery}"
                    </p>
                    <button
                      onClick={() => setShowCreateForm(true)}
                      className="inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                    >
                      <Plus size={16} className="mr-2" />
                      Crear nuevo cliente
                    </button>
                  </div>
                </div>
              ) : customers.length > 0 ? (
                <div className="p-2">
                  <div className="space-y-3">
                    {customers.map((customer) => {
                      const formattedCustomer = customerHelpers.formatCustomerForDisplay(customer);
                      const address = formatAddress(customer);
                      
                      return (
                        <div
                          key={customer.id}
                          onClick={() => handleSelectCustomer(customer)}
                          className={`
                            p-2 border border-gray-200 rounded-lg cursor-pointer transition-all hover:border-blue-300 hover:shadow-sm
                            ${selectedCustomerId === customer.id ? 'border-blue-500 bg-blue-50' : ''}
                          `}
                        >
                          <div className="flex items-start justify-between">
                            <div className="flex-1">
                              <div className="flex items-center space-x-2 mb-1">
                                <h4 className="font-medium text-gray-900">
                                  {formattedCustomer.name}
                                </h4>
                                {customerHelpers.isVipCustomer(customer) && (
                                  <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-yellow-100 text-yellow-800">
                                    VIP
                                  </span>
                                )}
                                {customerHelpers.isNewCustomer(customer) && (
                                  <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-green-100 text-green-800">
                                    Nuevo
                                  </span>
                                )}
                              </div>
                              
                              <div className="flex items-center space-x-4 text-sm text-gray-600">
                                <div className="flex items-center space-x-1">
                                  <Mail size={14} />
                                  <span>{customer.email}</span>
                                </div>
                                {customer.phone && (
                                  <div className="flex items-center space-x-1">
                                    <Phone size={14} />
                                    <span>{customer.phone}</span>
                                  </div>
                                )}
                              </div>
                              
                              {address && (
                                <div className="flex items-center space-x-1 text-sm text-gray-500 mt-1">
                                  <MapPin size={14} />
                                  <span>{address}</span>
                                </div>
                              )}
                              
                              <p className="text-sm text-gray-500 mt-1">
                                {formattedCustomer.subtitle}
                              </p>
                            </div>
                            
                            {selectedCustomerId === customer.id && (
                              <Check size={20} className="text-blue-600 flex-shrink-0" />
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  
                  {/* Opción para crear nuevo cliente */}
                  <div className="mt-4 pt-4 border-t border-gray-200">
                    <button
                      onClick={() => setShowCreateForm(true)}
                      className="w-full p-1 border-2 border-dashed border-gray-300 rounded-lg text-gray-600 hover:border-gray-400 hover:text-gray-700 transition-colors"
                    >
                      <Plus size={16} className="inline mr-2" />
                      Crear nuevo cliente
                    </button>
                  </div>
                </div>
              ) : (
                <div className="p-2">
                  <div className="text-center py-8">
                    <Search size={48} className="mx-auto text-gray-300 mb-4" />
                    <h3 className="text-sm font-medium text-gray-900 mb-2">
                      Buscar clientes
                    </h3>
                    <p className="text-gray-500">
                      Escribe para buscar por nombre, email o teléfono
                    </p>
                  </div>
                </div>
              )}
            </div>
          </>
        ) : (
          // Formulario de crear cliente
          <div className="flex-1 p-2">
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Nombre *
                  </label>
                  <input
                    type="text"
                    value={createFormData.first_name}
                    onChange={(e) => setCreateFormData(prev => ({ ...prev, first_name: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    placeholder="Nombre"
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Apellido *
                  </label>
                  <input
                    type="text"
                    value={createFormData.last_name}
                    onChange={(e) => setCreateFormData(prev => ({ ...prev, last_name: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    placeholder="Apellido"
                  />
                </div>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Email *
                </label>
                <input
                  type="email"
                  value={createFormData.email}
                  onChange={(e) => setCreateFormData(prev => ({ ...prev, email: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  placeholder="email@ejemplo.com"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Teléfono
                </label>
                <input
                  type="tel"
                  value={createFormData.phone}
                  onChange={(e) => setCreateFormData(prev => ({ ...prev, phone: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  placeholder="+52 55 1234 5678"
                />
              </div>
            </div>
          </div>
        )}

        {/* Footer */}
        <div className="flex items-center justify-between p-2 border-t border-gray-200">
          {showCreateForm ? (
            <>
              <button
                onClick={() => setShowCreateForm(false)}
                className="px-4 py-2 text-gray-600 hover:text-gray-800 transition-colors"
              >
                Volver a búsqueda
              </button>
              <div className="flex space-x-3">
                <button
                  onClick={handleClose}
                  className="px-4 py-2 text-gray-600 hover:text-gray-800 transition-colors"
                >
                  Cancelar
                </button>
                <button
                  onClick={handleCreateCustomer}
                  disabled={isCreating || !createFormData.email || !createFormData.first_name || !createFormData.last_name}
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  {isCreating ? 'Creando...' : 'Crear cliente'}
                </button>
              </div>
            </>
          ) : (
            <>
              <button
                onClick={() => setShowCreateForm(true)}
                className="inline-flex items-center px-4 py-2 text-blue-600 hover:text-blue-700 transition-colors"
              >
                <Plus size={16} className="mr-2" />
                Crear nuevo cliente
              </button>
              <button
                onClick={handleClose}
                className="px-4 py-2 text-gray-600 hover:text-gray-800 transition-colors"
              >
                Cancelar
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default CustomerSearchModal;