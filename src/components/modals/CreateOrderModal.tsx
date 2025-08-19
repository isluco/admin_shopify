// components/modals/CreateOrderModal.tsx - PARTE 1/4
'use client';

import React, { useState, useCallback } from 'react';
import { X, Search, Plus, Edit2, Trash2, Package, User, Tag, Globe, Loader2 } from 'lucide-react';
import ProductSearchModal from './ProductSearchModal';
import CustomerSearchModal from './CustomerSearchModal';
import DiscountModal from './DiscountModal';
import ShippingModal from './ShippingModal';

// ============================================================================
// INTERFACES
// ============================================================================

interface Product {
  id: string;
  name: string;
  variant: string;
  sku: string;
  price: number;
  quantity: number;
  image?: string;
  available_quantity?: number;
}

interface Customer {
  id?: number;
  email: string;
  first_name: string;
  last_name: string;
  phone?: string;
  addresses?: Array<{
    address1: string;
    city: string;
    province: string;
    zip: string;
    country: string;
  }>;
}

interface DiscountData {
  type: 'percentage' | 'fixed';
  value: number;
  reason: string;
}

interface ShippingData {
  name: string;
  price: number;
}

interface OrderData {
  products: Product[];
  customer: Customer | null;
  notes: string;
  tags: string[];
  market: string;
  currency: string;
  discount: DiscountData | null;
  shipping: ShippingData | null;
  tax_rate: number;
  payment_terms: string;
  is_paid: boolean;
}

interface CreateOrderModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (orderData: OrderData) => Promise<void>;
  addNotification: (text: string, type: 'success' | 'error' | 'info') => void;
}

// ============================================================================
// COMPONENTE PRINCIPAL
// ============================================================================

const CreateOrderModal: React.FC<CreateOrderModalProps> = ({
  isOpen,
  onClose,
  onSubmit,
  addNotification
}) => {
  // ============================================================================
  // ESTADOS PRINCIPALES
  // ============================================================================
  
  const [orderData, setOrderData] = useState<OrderData>({
    products: [],
    customer: null,
    notes: '',
    tags: [],
    market: 'Mexico',
    currency: 'MXN',
    discount: null,
    shipping: null,
    tax_rate: 0.16,
    payment_terms: 'immediate',
    is_paid: false
  });

  // Estados para modales
  const [showProductSearch, setShowProductSearch] = useState(false);
  const [showDiscountModal, setShowDiscountModal] = useState(false);
  const [showShippingModal, setShowShippingModal] = useState(false);
  const [showCustomerSearch, setShowCustomerSearch] = useState(false);

  // Estados temporales para formularios
  const [newTag, setNewTag] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // ============================================================================
  // FUNCIONES AUXILIARES
  // ============================================================================

  // Formatear precio
  const formatPrice = useCallback((price: number) => {
    return new Intl.NumberFormat('es-MX', {
      style: 'currency',
      currency: orderData.currency
    }).format(price);
  }, [orderData.currency]);

  // Cálculos
  const subtotal = orderData.products.reduce((sum, product) => sum + (product.price * product.quantity), 0);
  
  const discountAmount = orderData.discount 
    ? orderData.discount.type === 'percentage' 
      ? subtotal * (orderData.discount.value / 100)
      : orderData.discount.value
    : 0;

  const subtotalAfterDiscount = subtotal - discountAmount;
  const shippingAmount = orderData.shipping?.price || 0;
  const taxAmount = (subtotalAfterDiscount + shippingAmount) * orderData.tax_rate;
  const total = subtotalAfterDiscount + shippingAmount + taxAmount;


  // ============================================================================
  // HANDLERS PARA PRODUCTOS
  // ============================================================================

  // Agregar producto desde el modal de búsqueda
  const handleAddProducts = useCallback((products: Product[]) => {
    setOrderData(prev => {
      // Crear un Set con los IDs existentes para evitar duplicados
      const existingIds = new Set(prev.products.map(p => p.id));
      
      // Filtrar productos que no estén ya agregados
      const newProducts = products.filter(product => !existingIds.has(product.id));
      
      // Programar notificaciones para el siguiente ciclo de render
      setTimeout(() => {
        const duplicateCount = products.length - newProducts.length;
        if (duplicateCount > 0) {
          addNotification(`${duplicateCount} producto(s) ya estaban agregado(s)`, 'info');
        }
        
        if (newProducts.length > 0) {
          addNotification(`${newProducts.length} producto(s) agregado(s)`, 'success');
        }
      }, 0);
      
      // Si hay productos nuevos, agregarlos
      if (newProducts.length > 0) {
        return {
          ...prev,
          products: [...prev.products, ...newProducts]
        };
      }
      
      return prev;
    });
    setShowProductSearch(false);
  }, [addNotification]);

  // Actualizar cantidad de producto
  const updateProductQuantity = useCallback((productId: string, quantity: number) => {
    if (quantity <= 0) {
      setOrderData(prev => ({
        ...prev,
        products: prev.products.filter(p => p.id !== productId)
      }));
      return;
    }

    // Validar cantidad disponible si existe - SIN LLAMAR addNotification aquí
    const product = orderData.products.find(p => p.id === productId);
    if (product?.available_quantity && quantity > product.available_quantity) {
      // Programar la notificación para después del render
      setTimeout(() => {
        addNotification(`Solo hay ${product.available_quantity} unidades disponibles`, 'error');
      }, 0);
      
      // No actualizar el estado si excede la cantidad disponible
      return;
    }

    setOrderData(prev => ({
      ...prev,
      products: prev.products.map(p => 
        p.id === productId ? { ...p, quantity } : p
      )
    }));
  }, [orderData.products, addNotification]);

  // Eliminar producto
  const removeProduct = useCallback((productId: string) => {
    setOrderData(prev => ({
      ...prev,
      products: prev.products.filter(p => p.id !== productId)
    }));
  }, []);

  // ============================================================================
  // HANDLERS PARA CLIENTE
  // ============================================================================

  // Seleccionar cliente existente
  const handleSelectCustomer = useCallback((customer: Customer) => {
    setOrderData(prev => ({
      ...prev,
      customer: customer
    }));
    setShowCustomerSearch(false);
    
    // Programar notificación para después del render
    setTimeout(() => {
      addNotification(`Cliente ${customer.first_name} ${customer.last_name} seleccionado`, 'success');
    }, 0);
  }, [addNotification]);

  // Crear nuevo cliente
  const handleCreateCustomer = useCallback((customerData: {
    email: string;
    first_name: string;
    last_name: string;
    phone?: string;
  }) => {
    // Crear el objeto customer con estructura completa
    const newCustomer: Customer = {
      email: customerData.email,
      first_name: customerData.first_name,
      last_name: customerData.last_name,
      phone: customerData.phone,
      addresses: []
    };

    setOrderData(prev => ({
      ...prev,
      customer: newCustomer
    }));
    
    // Programar notificación para después del render
    setTimeout(() => {
      addNotification(`Cliente ${customerData.first_name} ${customerData.last_name} creado`, 'success');
    }, 0);
  }, [addNotification]);

  const safeNotify = useCallback((message: string, type: 'success' | 'error' | 'info') => {
    setTimeout(() => {
      addNotification(message, type);
    }, 0);
  }, [addNotification]);

  // Remover cliente seleccionado
  const handleRemoveCustomer = useCallback(() => {
    setOrderData(prev => ({
      ...prev,
      customer: null
    }));
  }, []);

  // ============================================================================
  // HANDLERS PARA ETIQUETAS
  // ============================================================================

  // Agregar etiqueta
  const addTag = useCallback(() => {
    if (newTag.trim() && !orderData.tags.includes(newTag.trim())) {
      setOrderData(prev => ({
        ...prev,
        tags: [...prev.tags, newTag.trim()]
      }));
      setNewTag('');
    }
  }, [newTag, orderData.tags]);

  // Eliminar etiqueta
  const removeTag = useCallback((tag: string) => {
    setOrderData(prev => ({
      ...prev,
      tags: prev.tags.filter(t => t !== tag)
    }));
  }, []);

  // ============================================================================
  // HANDLERS PARA DESCUENTO Y ENVÍO
  // ============================================================================

  // Aplicar descuento
  const handleApplyDiscount = useCallback((discountData: DiscountData) => {
    setOrderData(prev => ({
      ...prev,
      discount: discountData
    }));
    setShowDiscountModal(false);
  }, []);

  // Aplicar envío
  const handleApplyShipping = useCallback((shippingData: ShippingData) => {
    setOrderData(prev => ({
      ...prev,
      shipping: shippingData
    }));
    setShowShippingModal(false);
  }, []);

  // ============================================================================
  // HANDLERS PRINCIPALES
  // ============================================================================

  // Manejar envío del formulario
  const handleSubmit = useCallback(async () => {
    // Validaciones
    if (orderData.products.length === 0) {
      addNotification('Agrega al menos un producto', 'error');
      return;
    }

    if (!orderData.customer) {
      addNotification('Selecciona un cliente', 'error');
      return;
    }

    setIsSubmitting(true);
    try {
      await onSubmit(orderData);
      // El modal se cerrará desde el componente padre
    } catch (error) {
      console.error('Error creating order:', error);
      addNotification('Error al crear el pedido', 'error');
    } finally {
      setIsSubmitting(false);
    }
  }, [orderData, onSubmit, addNotification]);

  // Reset al cerrar modal
  const handleClose = useCallback(() => {
    // Reset completo del estado
    setOrderData({
      products: [],
      customer: null,
      notes: '',
      tags: [],
      market: 'Mexico',
      currency: 'MXN',
      discount: null,
      shipping: null,
      tax_rate: 0.16,
      payment_terms: 'immediate',
      is_paid: false
    });
    setNewTag('');
    // Cerrar todos los modales
    setShowProductSearch(false);
    setShowDiscountModal(false);
    setShowShippingModal(false);
    setShowCustomerSearch(false);
    setIsSubmitting(false);
    // Llamar al onClose original
    onClose();
  }, [onClose]);

  // CreateOrderModal.tsx - PARTE 3/4 (JSX - Panel Izquierdo)

  // ✅ RETURN CONDICIONAL DESPUÉS de todos los hooks
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-gray-100 rounded-lg max-w-7xl w-full max-h-[95vh] overflow-hidden flex">
        
        {/* Panel Izquierdo - Productos y Cliente */}
        <div className="flex-1 flex flex-col">
          {/* Header */}
          <div className="flex items-center justify-between p-2 border-b border-gray-200">
            <h2 className="text-sm font-semibold">Crear pedido</h2>
            <button onClick={handleClose} className="text-gray-400 hover:text-gray-600">
              <X size={20} />
            </button>
          </div>

          {/* Contenido scrolleable */}
          <div className="flex-1 overflow-y-auto px-6 space-y-6">
            
            {/* Sección Productos */}
            <div className="p-4 bg-white rounded-xl border border-gray-300 my-4">
              <h3 className="text-sm font-medium mb-3">Productos</h3>
              
              {/* Buscador de productos */}
              <div className="flex space-x-2 mb-4">
                <button
                  onClick={() => setShowProductSearch(true)}
                  className="flex items-center space-x-2 px-4  border border-gray-300 rounded-md hover:bg-gray-50 flex-1"
                >
                  <Search size={16} />
                  <span className="text-gray-500 text-xs">Buscar productos</span>
                </button>
                <button
                  onClick={() => setShowProductSearch(true)}
                  className="px-4  border border-gray-300 rounded-md hover:bg-gray-50 text-xs"
                >
                  Explorar
                </button>
                <button className="px-4  border border-gray-300 rounded-md hover:bg-gray-50 text-xs">
                  Agregar artículo personalizado
                </button>
              </div>

              {/* Lista de productos agregados - VERSIÓN MEJORADA */}
              {orderData.products.length > 0 ? (
                <div className="space-y-3">
                  {orderData.products.map((product, index) => (
                    <div key={`product-${product.id}-${index}`} className="flex items-center space-x-4 p-2 border border-gray-200 rounded-lg">
                      <div className="w-12 h-12 bg-gray-100 rounded-lg flex items-center justify-center">
                        {product.image ? (
                          <img 
                            src={product.image} 
                            alt={product.name}
                            className="w-full h-full object-cover rounded-lg"
                          />
                        ) : (
                          <Package size={20} className="text-gray-400" />
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <h4 className="text-sm font-medium text-gray-900 truncate">
                          {product.name}
                        </h4>
                        <p className="text-xs text-gray-500 truncate">
                          {product.variant} • SKU: {product.sku}
                        </p>
                        {product.available_quantity && (
                          <p className="text-xs text-gray-400">
                            Disponible: {product.available_quantity}
                          </p>
                        )}
                      </div>
                      <div className="flex items-center space-x-2">
                        <input
                          type="number"
                          min="1"
                          max={product.available_quantity || 9999}
                          value={product.quantity}
                          onChange={(e) => {
                            const newQuantity = parseInt(e.target.value) || 1;
                            updateProductQuantity(product.id, newQuantity);
                          }}
                          className="w-16 border border-gray-300 rounded-md px-2 py-1 text-sm text-center"
                        />
                        <span className="text-sm text-gray-600">
                          ${(product.price * product.quantity).toFixed(2)}
                        </span>
                        <button
                          onClick={() => removeProduct(product.id)}
                          className="text-red-500 hover:text-red-700"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-gray-500">
                  <Package size={48} className="mx-auto mb-2 text-gray-300" />
                  <p className="text-sm">No hay productos agregados</p>
                  <p className="text-xs">Busca productos para agregar a este pedido</p>
                </div>
              )}
            </div>

            {/* Sección Pago */}
            <div className="p-4 bg-white rounded-xl border border-gray-300">
              <h3 className="text-sm font-medium mb-3">Pago</h3>
              <div className=" rounded-xl p-3 border border-gray-200 space-y-3">
                
                {/* Subtotal */}
                <div className="flex justify-between">
                  <span className="text-xs text-gray-600">
                    Subtotal • {orderData.products.length} artículo(s) • {orderData.products.reduce((sum, p) => sum + p.quantity, 0)} unidades
                  </span>
                  <span className="text-xs">{formatPrice(subtotal)}</span>
                </div>

                {/* Descuento */}
                {orderData.discount ? (
                  <div className="flex justify-between items-center">
                    <div className="flex items-center space-x-2">
                      <span className="text-xs text-gray-600">Descuento</span>
                      <span className="text-xs text-gray-500">({orderData.discount.reason})</span>
                      <button
                        onClick={() => setOrderData(prev => ({ ...prev, discount: null }))}
                        className="text-red-500 hover:text-red-700"
                      >
                        <X size={14} />
                      </button>
                    </div>
                    <span className="text-xs text-red-600">-{formatPrice(discountAmount)}</span>
                  </div>
                ) : (
                  <div className="flex justify-between items-center">
                    <button
                      onClick={() => setShowDiscountModal(true)}
                      className="text-blue-600 hover:text-blue-800 text-xs"
                    >
                      Agregar descuento
                    </button>
                  </div>
                )}

                {/* Envío */}
                {orderData.shipping ? (
                  <div className="flex justify-between items-center">
                    <div className="flex items-center space-x-2">
                      <span className="text-xs text-gray-600">{orderData.shipping.name}</span>
                      <button
                        onClick={() => setOrderData(prev => ({ ...prev, shipping: null }))}
                        className="text-red-500 hover:text-red-700"
                      >
                        <X size={14} />
                      </button>
                    </div>
                    <span className="text-xs">{formatPrice(orderData.shipping.price)}</span>
                  </div>
                ) : (
                  <div className="flex justify-between items-center">
                    <button
                      onClick={() => setShowShippingModal(true)}
                      className="text-blue-600 hover:text-blue-800 text-xs"
                    >
                      Agregar envío o entrega
                    </button>
                  </div>
                )}

                {/* Impuestos */}
                <div className="flex justify-between">
                  <span className="text-xs text-gray-600">
                    Impuesto estimado ({(orderData.tax_rate * 100).toFixed(0)}%)
                  </span>
                  <span className="text-xs">{formatPrice(taxAmount)}</span>
                </div>

                {/* Total */}
                <div className="border-t pt-3">
                  <div className="flex justify-between text-xs font-semibold">
                    <span>Total</span>
                    <span>{formatPrice(total)}</span>
                  </div>
                </div>
              </div>

              {/* Condiciones de pago */}
              <div className="mt-4">
                <label className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    checked={orderData.payment_terms !== 'immediate'}
                    onChange={(e) => setOrderData(prev => ({
                      ...prev,
                      payment_terms: e.target.checked ? 'net_30' : 'immediate',
                      is_paid: !e.target.checked
                    }))}
                    className="rounded border-gray-300"
                  />
                  <span className="text-sm">Pago con vencimiento posterior</span>
                </label>
                
                {orderData.payment_terms !== 'immediate' && (
                  <div className="mt-2">
                    <select
                      value={orderData.payment_terms}
                      onChange={(e) => setOrderData(prev => ({ ...prev, payment_terms: e.target.value }))}
                      className="w-full border border-gray-300 rounded-md px-3  text-sm"
                    >
                      <option value="immediate">Pago tras la recepción</option>
                      <option value="net_7">En un plazo de 7 días</option>
                      <option value="net_15">En un plazo de 15 días</option>
                      <option value="net_30">En un plazo de 30 días</option>
                      <option value="net_45">En un plazo de 45 días</option>
                      <option value="net_60">En un plazo de 60 días</option>
                      <option value="net_90">En un plazo de 90 días</option>
                    </select>
                    <p className="text-xs text-gray-500 mt-1">
                      El saldo se puede recaudar desde la página del pedido.
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Footer con botones */}
          <div className="border-t border-gray-200 p-2 flex space-x-3">
            <button
              onClick={handleClose}
              className="flex-1 px-4  border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50"
            >
              Cancelar
            </button>
            <button className="px-4  border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50">
              Enviar factura
            </button>
            <button
              onClick={handleSubmit}
              disabled={orderData.products.length === 0 || !orderData.customer || isSubmitting}
              className="flex-1 px-4  bg-gray-800 text-white rounded-md hover:bg-gray-900 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center space-x-2"
            >
              {isSubmitting ? (
                <>
                  <Loader2 size={16} className="animate-spin" />
                  <span>Creando...</span>
                </>
              ) : (
                <span>{orderData.payment_terms === 'immediate' ? 'Marcar como pagado' : 'Crear pedido'}</span>
              )}
            </button>
          </div>
        </div>
        {/* Panel Derecho - Información del Pedido */}
        <div className="w-80 bg-gray-100 border-l border-gray-200 flex flex-col">
          <div className=" m-4 space-y-6 overflow-y-auto flex-1">
            
            {/* Notas */}
            <div className="p-4 bg-white rounded-xl border border-gray-300 my-4">
              <div className="flex items-center justify-between mb-2">
                <h4 className="text-sm font-semibold text-gray-900">Notas</h4>
                <Edit2 size={14} className="text-gray-400" />
              </div>
              <textarea
                value={orderData.notes}
                onChange={(e) => setOrderData(prev => ({ ...prev, notes: e.target.value }))}
                placeholder="Agregar notas..."
                className="w-full border border-gray-300 rounded-md px-3  text-sm h-20 resize-none"
              />
            </div>

            {/* Cliente - VERSIÓN MEJORADA */}
            <div className="p-4 bg-white rounded-xl border border-gray-300 my-4">
              <h4 className="text-md font-semibold text-gray-900 mb-2">Cliente</h4>
              {orderData.customer ? (
                <div className="border border-gray-200 rounded-md p-3 bg-white">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs">{orderData.customer.first_name} {orderData.customer.last_name}</span>
                    <button
                      onClick={handleRemoveCustomer}
                      className="text-gray-400 hover:text-gray-600"
                    >
                      <X size={14} />
                    </button>
                  </div>
                  <p className="text-xs text-gray-600">{orderData.customer.email}</p>
                  {orderData.customer.phone && (
                    <p className="text-xs text-gray-600">{orderData.customer.phone}</p>
                  )}
                </div>
              ) : (
                <div className="space-y-2">
                  <button
                    onClick={() => setShowCustomerSearch(true)}
                    className="w-full flex items-center justify-center space-x-2 px-3  border border-gray-300 rounded-md text-xs hover:bg-gray-50"
                  >
                    <Search size={16} className="text-gray-400" />
                    <span>Busca o crea un cliente</span>
                  </button>
                </div>
              )}
            </div>

            {/* Mercados */}
            <div className="p-4 bg-white rounded-xl border border-gray-300 my-4">
              <h4 className="text-sm font-semibold text-gray-900 mb-2">Mercados</h4>
              <div className="space-y-2">
                <div className="flex items-center space-x-2">
                  <Globe size={16} className="text-gray-400" />
                  <select
                    value={orderData.market}
                    onChange={(e) => setOrderData(prev => ({ ...prev, market: e.target.value }))}
                    className="flex-1 border border-gray-300 rounded-md px-3  text-sm"
                  >
                    <option value="Mexico">México</option>
                    <option value="USA">Estados Unidos</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm text-gray-600 mb-1">Moneda</label>
                  <select
                    value={orderData.currency}
                    onChange={(e) => setOrderData(prev => ({ ...prev, currency: e.target.value }))}
                    className="w-full border border-gray-300 rounded-md px-3  text-sm"
                  >
                    <option value="MXN" className="text-sm">Peso mexicano (MXN)</option>
                    <option value="USD">Dólar estadounidense (USD)</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Etiquetas */}
            <div className="p-4 bg-white rounded-xl border border-gray-300 my-4">
              <div className="flex items-center justify-between mb-2">
                <h4 className="text-sm font-semibold text-gray-900">Etiquetas</h4>
                <Edit2 size={14} className="text-gray-400" />
              </div>
              <div className="space-y-2">
                <div className="flex space-x-2">
                  <input
                    type="text"
                    value={newTag}
                    onChange={(e) => setNewTag(e.target.value)}
                    onKeyPress={(e) => e.key === 'Enter' && addTag()}
                    placeholder="Agregar etiqueta"
                    className="flex-1 border border-gray-300 rounded-md px-3  text-sm"
                  />
                  <button
                    onClick={addTag}
                    className="px-3  bg-gray-800 text-white rounded-md text-sm hover:bg-gray-900"
                  >
                    <Plus size={14} />
                  </button>
                </div>
                {orderData.tags.length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {orderData.tags.map((tag) => (
                      <span
                        key={tag}
                        className="inline-flex items-center space-x-1 bg-gray-200 text-gray-800 px-2 py-1 rounded-md text-xs"
                      >
                        <span>{tag}</span>
                        <button
                          onClick={() => removeTag(tag)}
                          className="text-gray-500 hover:text-gray-700"
                        >
                          <X size={12} />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ============================================================================ */}
      {/* MODALES */}
      {/* ============================================================================ */}

      {/* Modal de búsqueda de productos */}
      <ProductSearchModal
        isOpen={showProductSearch}
        onClose={() => setShowProductSearch(false)}
        onAddProducts={handleAddProducts}
        addNotification={addNotification}
      />

      {/* Modal de búsqueda de clientes */}
      <CustomerSearchModal
        isOpen={showCustomerSearch}
        onClose={() => setShowCustomerSearch(false)}
        onSelectCustomer={handleSelectCustomer}
        onCreateCustomer={handleCreateCustomer}
        addNotification={addNotification}
      />

      {/* Modal de descuento */}
      <DiscountModal
        isOpen={showDiscountModal}
        onClose={() => setShowDiscountModal(false)}
        onApply={handleApplyDiscount}
        addNotification={addNotification}
        currency={orderData.currency}
      />

      {/* Modal de envío */}
      <ShippingModal
        isOpen={showShippingModal}
        onClose={() => setShowShippingModal(false)}
        onApply={handleApplyShipping}
        addNotification={addNotification}
        currency={orderData.currency}
      />
    </div>
  );
};

export default CreateOrderModal;