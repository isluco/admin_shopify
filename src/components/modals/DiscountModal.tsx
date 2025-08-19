// components/modals/DiscountModal.tsx
'use client';

import React, { useState, useCallback } from 'react';
import { X, Percent, DollarSign } from 'lucide-react';

interface DiscountData {
  type: 'percentage' | 'fixed';
  value: number;
  reason: string;
}

interface DiscountModalProps {
  isOpen: boolean;
  onClose: () => void;
  onApply: (discountData: DiscountData) => void;
  addNotification: (text: string, type: 'success' | 'error' | 'info') => void;
  currency?: string;
}

const DiscountModal: React.FC<DiscountModalProps> = ({
  isOpen,
  onClose,
  onApply,
  addNotification,
  currency = 'MXN'
}) => {
  const [formData, setFormData] = useState<DiscountData>({
    type: 'percentage',
    value: 0,
    reason: ''
  });

  const [errors, setErrors] = useState<Record<string, string>>({});

  // Validar formulario
  const validateForm = useCallback(() => {
    const newErrors: Record<string, string> = {};

    if (!formData.value || formData.value <= 0) {
      newErrors.value = 'El valor debe ser mayor a 0';
    }

    if (formData.type === 'percentage' && formData.value > 100) {
      newErrors.value = 'El porcentaje no puede ser mayor a 100%';
    }

    if (!formData.reason.trim()) {
      newErrors.reason = 'El motivo es requerido';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }, [formData]);

  // Manejar aplicación del descuento
  const handleApply = useCallback(() => {
    if (!validateForm()) {
      addNotification('Por favor completa todos los campos correctamente', 'error');
      return;
    }

    onApply(formData);
    
    // Reset form
    setFormData({
      type: 'percentage',
      value: 0,
      reason: ''
    });
    setErrors({});
    
    addNotification('Descuento aplicado correctamente', 'success');
  }, [formData, validateForm, onApply, addNotification]);

  // Manejar cierre
  const handleClose = useCallback(() => {
    setFormData({
      type: 'percentage',
      value: 0,
      reason: ''
    });
    setErrors({});
    onClose();
  }, [onClose]);

  // Formatear preview del descuento
  const getDiscountPreview = useCallback(() => {
    if (!formData.value) return '0';
    
    if (formData.type === 'percentage') {
      return `${formData.value}%`;
    } else {
      return new Intl.NumberFormat('es-MX', {
        style: 'currency',
        currency: currency
      }).format(formData.value);
    }
  }, [formData, currency]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[60]">
      <div className="bg-white rounded-lg w-full max-w-md mx-4 shadow-xl">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-gray-200">
          <h3 className="text-lg font-semibold text-gray-900">Agregar descuento</h3>
          <button
            onClick={handleClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
          >
            <X size={20} />
          </button>
        </div>
        
        {/* Content */}
        <div className="p-4 space-y-4">
          {/* Tipo de descuento */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Tipo de descuento
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setFormData(prev => ({ ...prev, type: 'percentage', value: 0 }))}
                className={`
                  flex items-center justify-center space-x-2 p-3 border rounded-lg transition-all
                  ${formData.type === 'percentage' 
                    ? 'border-blue-500 bg-blue-50 text-blue-700' 
                    : 'border-gray-300 hover:border-gray-400'
                  }
                `}
              >
                <Percent size={16} />
                <span>Porcentaje</span>
              </button>
              
              <button
                type="button"
                onClick={() => setFormData(prev => ({ ...prev, type: 'fixed', value: 0 }))}
                className={`
                  flex items-center justify-center space-x-2 p-3 border rounded-lg transition-all
                  ${formData.type === 'fixed' 
                    ? 'border-blue-500 bg-blue-50 text-blue-700' 
                    : 'border-gray-300 hover:border-gray-400'
                  }
                `}
              >
                <DollarSign size={16} />
                <span>Cantidad fija</span>
              </button>
            </div>
          </div>
          
          {/* Valor del descuento */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              {formData.type === 'percentage' ? 'Porcentaje de descuento' : 'Cantidad de descuento'}
            </label>
            <div className="relative">
              <input
                type="number"
                min="0"
                max={formData.type === 'percentage' ? 100 : undefined}
                step={formData.type === 'percentage' ? 1 : 0.01}
                value={formData.value || ''}
                onChange={(e) => setFormData(prev => ({ 
                  ...prev, 
                  value: parseFloat(e.target.value) || 0 
                }))}
                className={`
                  w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500
                  ${errors.value ? 'border-red-500' : 'border-gray-300'}
                `}
                placeholder={formData.type === 'percentage' ? '10' : '100.00'}
              />
              <div className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-500">
                {formData.type === 'percentage' ? '%' : currency}
              </div>
            </div>
            {errors.value && (
              <p className="text-red-500 text-sm mt-1">{errors.value}</p>
            )}
          </div>
          
          {/* Motivo del descuento */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Motivo del descuento
            </label>
            <input
              type="text"
              value={formData.reason}
              onChange={(e) => setFormData(prev => ({ ...prev, reason: e.target.value }))}
              className={`
                w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500
                ${errors.reason ? 'border-red-500' : 'border-gray-300'}
              `}
              placeholder="Ej: Descuento por volumen, Cliente VIP, etc."
            />
            {errors.reason && (
              <p className="text-red-500 text-sm mt-1">{errors.reason}</p>
            )}
          </div>

          {/* Preview del descuento */}
          {formData.value > 0 && (
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
              <div className="text-sm text-blue-700">
                <span className="font-medium">Vista previa:</span> Descuento de {getDiscountPreview()}
              </div>
              {formData.reason && (
                <div className="text-sm text-blue-600 mt-1">
                  Motivo: {formData.reason}
                </div>
              )}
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
            className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            Aplicar descuento
          </button>
        </div>
      </div>
    </div>
  );
};

export default DiscountModal;