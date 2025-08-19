// components/modals/ShippingModal.tsx
'use client';

import React, { useState, useCallback } from 'react';
import { X, Truck, Package, Clock, MapPin, Plus } from 'lucide-react';

interface ShippingData {
  name: string;
  price: number;
}

interface ShippingModalProps {
  isOpen: boolean;
  onClose: () => void;
  onApply: (shippingData: ShippingData) => void;
  addNotification: (text: string, type: 'success' | 'error' | 'info') => void;
  currency?: string;
}

// Opciones predefinidas de envío
const PRESET_SHIPPING_OPTIONS = [
  {
    name: 'Envío estándar',
    price: 99,
    icon: Package,
    description: '5-7 días hábiles'
  },
  {
    name: 'Envío express',
    price: 199,
    icon: Truck,
    description: '2-3 días hábiles'
  },
  {
    name: 'Envío mismo día',
    price: 299,
    icon: Clock,
    description: 'Entrega el mismo día'
  },
  {
    name: 'Recolección en tienda',
    price: 0,
    icon: MapPin,
    description: 'Sin costo - Cliente recoge'
  }
];

const ShippingModal: React.FC<ShippingModalProps> = ({
  isOpen,
  onClose,
  onApply,
  addNotification,
  currency = 'MXN'
}) => {
  const [formData, setFormData] = useState<ShippingData>({
    name: '',
    price: 0
  });

  const [selectedPreset, setSelectedPreset] = useState<string | null>(null);
  const [isCustom, setIsCustom] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Formatear precio
  const formatPrice = useCallback((price: number) => {
    return new Intl.NumberFormat('es-MX', {
      style: 'currency',
      currency: currency
    }).format(price);
  }, [currency]);

  // Validar formulario
  const validateForm = useCallback(() => {
    const newErrors: Record<string, string> = {};

    if (!formData.name.trim()) {
      newErrors.name = 'El nombre del método de envío es requerido';
    }

    if (formData.price < 0) {
      newErrors.price = 'El precio no puede ser negativo';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }, [formData]);

  // Seleccionar opción predefinida
  const handlePresetSelect = useCallback((option: typeof PRESET_SHIPPING_OPTIONS[0]) => {
    setFormData({
      name: option.name,
      price: option.price
    });
    setSelectedPreset(option.name);
    setIsCustom(false);
    setErrors({});
  }, []);

  // Activar modo personalizado
  const handleCustomMode = useCallback(() => {
    setIsCustom(true);
    setSelectedPreset(null);
    setFormData({
      name: '',
      price: 0
    });
    setErrors({});
  }, []);

  // Manejar aplicación del envío
  const handleApply = useCallback(() => {
    if (!validateForm()) {
      addNotification('Por favor completa todos los campos correctamente', 'error');
      return;
    }

    onApply(formData);
    
    // Reset form
    setFormData({
      name: '',
      price: 0
    });
    setSelectedPreset(null);
    setIsCustom(false);
    setErrors({});
    
    addNotification('Método de envío agregado correctamente', 'success');
  }, [formData, validateForm, onApply, addNotification]);

  // Manejar cierre
  const handleClose = useCallback(() => {
    setFormData({
      name: '',
      price: 0
    });
    setSelectedPreset(null);
    setIsCustom(false);
    setErrors({});
    onClose();
  }, [onClose]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[60]">
      <div className="bg-white rounded-lg w-full max-w-lg mx-4 shadow-xl">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-gray-200">
          <h3 className="text-lg font-semibold text-gray-900">Agregar envío o entrega</h3>
          <button
            onClick={handleClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
          >
            <X size={20} />
          </button>
        </div>
        
        {/* Content */}
        <div className="p-4 space-y-4">
          
          {!isCustom ? (
            <>
              {/* Opciones predefinidas */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-3">
                  Selecciona un método de envío
                </label>
                <div className="space-y-2">
                  {PRESET_SHIPPING_OPTIONS.map((option) => {
                    const IconComponent = option.icon;
                    const isSelected = selectedPreset === option.name;
                    
                    return (
                      <button
                        key={option.name}
                        type="button"
                        onClick={() => handlePresetSelect(option)}
                        className={`
                          w-full flex items-center justify-between p-3 border rounded-lg transition-all text-left
                          ${isSelected 
                            ? 'border-blue-500 bg-blue-50' 
                            : 'border-gray-300 hover:border-gray-400 hover:bg-gray-50'
                          }
                        `}
                      >
                        <div className="flex items-center space-x-3">
                          <IconComponent 
                            size={20} 
                            className={isSelected ? 'text-blue-600' : 'text-gray-500'} 
                          />
                          <div>
                            <div className={`font-medium ${isSelected ? 'text-blue-900' : 'text-gray-900'}`}>
                              {option.name}
                            </div>
                            <div className={`text-sm ${isSelected ? 'text-blue-700' : 'text-gray-500'}`}>
                              {option.description}
                            </div>
                          </div>
                        </div>
                        <div className={`font-semibold ${isSelected ? 'text-blue-900' : 'text-gray-900'}`}>
                          {option.price === 0 ? 'Gratis' : formatPrice(option.price)}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Opción personalizada */}
              <div className="pt-2 border-t border-gray-200">
                <button
                  type="button"
                  onClick={handleCustomMode}
                  className="w-full p-3 border-2 border-dashed border-gray-300 rounded-lg text-gray-600 hover:border-gray-400 hover:text-gray-700 transition-colors"
                >
                  <Plus size={16} className="inline mr-2" />
                  Agregar método personalizado
                </button>
              </div>
            </>
          ) : (
            <>
              {/* Formulario personalizado */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Nombre del método de envío
                </label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                  className={`
                    w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500
                    ${errors.name ? 'border-red-500' : 'border-gray-300'}
                  `}
                  placeholder="Ej: Envío personalizado, Mensajería especial"
                />
                {errors.name && (
                  <p className="text-red-500 text-sm mt-1">{errors.name}</p>
                )}
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Precio del envío
                </label>
                <div className="relative">
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={formData.price || ''}
                    onChange={(e) => setFormData(prev => ({ 
                      ...prev, 
                      price: parseFloat(e.target.value) || 0 
                    }))}
                    className={`
                      w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500
                      ${errors.price ? 'border-red-500' : 'border-gray-300'}
                    `}
                    placeholder="0.00"
                  />
                  <div className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-500">
                    {currency}
                  </div>
                </div>
                {errors.price && (
                  <p className="text-red-500 text-sm mt-1">{errors.price}</p>
                )}
              </div>

              {/* Botón para regresar */}
              <div className="pt-2 border-t border-gray-200">
                <button
                  type="button"
                  onClick={() => setIsCustom(false)}
                  className="text-blue-600 hover:text-blue-700 text-sm transition-colors"
                >
                  ← Regresar a opciones predefinidas
                </button>
              </div>
            </>
          )}

          {/* Preview del envío */}
          {formData.name && (
            <div className="bg-green-50 border border-green-200 rounded-lg p-3">
              <div className="text-sm text-green-700">
                <span className="font-medium">Método seleccionado:</span> {formData.name}
              </div>
              <div className="text-sm text-green-600 mt-1">
                Costo: {formData.price === 0 ? 'Gratis' : formatPrice(formData.price)}
              </div>
            </div>
          )}
        </div>
        
        {/* Footer */}
        <div className="flex space-x-3 p-4 border-t border-gray-200">
          <button
            onClick={handleClose}
            className="flex-1 px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors"
          >
            Cancelar
          </button>
          <button
            onClick={handleApply}
            disabled={!formData.name}
            className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            Agregar método
          </button>
        </div>
      </div>
    </div>
  );
};

export default ShippingModal;