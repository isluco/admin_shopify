// views/OrdersView.tsx - Actualización para incluir CreateOrderModal

'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { 
  Search, 
  Download, 
  Plus,
  Filter,
  MoreHorizontal,
  Eye,
  Edit,
  CheckCircle,
  Clock,
  AlertCircle,
  Loader2,
  X,
  Package,
  Truck,
  CreditCard
} from 'lucide-react';

// Importar el modal de crear pedido
import CreateOrderModal from '../modals/CreateOrderModal';

// Importar los servicios API
import { 
  apiGetOrders, 
  apiGetOrderDetail, 
  apiCreateOrder,
  apiPrepareOrder,
  apiMarkOrderPaid,
  transformApiOrderToOrder,
  type OrderFilters 
} from '@/lib/api';

// Interfaces TypeScript (mantener las existentes)
interface Product {
  name: string;
  variant: string;
  sku: string;
  price: number;
  quantity: number;
}

interface Order {
  id: string;
  orderId: string;
  date: string;
  customer: string;
  channel: string;
  total: number;
  paymentStatus: 'paid' | 'pending' | 'refunded';
  fulfillmentStatus: 'fulfilled' | 'unfulfilled' | 'partial';
  items: number;
  deliveryMethod: string;
  tags: string[];
  products: Product[];
}

interface OrdersViewProps {
  addNotification: (text: string, type: 'success' | 'error' | 'info') => void;
  selectedOrder: Order | null;
  setSelectedOrder: (order: Order | null) => void;
  onOrderUpdate: (order: Order) => void;
  onMarkAsPaid: (orderId: string) => void;
  onPrepareOrder: (orderId: string) => void;
  isOrderLoading: (orderId: string) => boolean;
}

// Interface para datos del nuevo pedido
interface OrderData {
  products: Array<{
    id: string;
    name: string;
    variant: string;
    sku: string;
    price: number;
    quantity: number;
    image?: string;
    available_quantity?: number;
  }>;
  customer: {
    id?: string;
    email: string;
    first_name: string;
    last_name: string;
    phone?: string;
  } | null;
  notes: string;
  tags: string[];
  market: string;
  currency: string;
  discount: {
    type: 'percentage' | 'fixed';
    value: number;
    reason: string;
  } | null;
  shipping: {
    name: string;
    price: number;
  } | null;
  tax_rate: number;
  payment_terms: string;
  is_paid: boolean;
}

type FilterType = 'all' | 'unprepared' | 'unpaid' | 'open' | 'archived';

const OrdersView: React.FC<OrdersViewProps> = ({
  addNotification,
  selectedOrder,
  setSelectedOrder,
  onOrderUpdate,
  onMarkAsPaid,
  onPrepareOrder,
  isOrderLoading
}) => {
  // Estados principales (mantener los existentes)
  const [orders, setOrders] = useState<Order[]>([]);
  const [filteredOrders, setFilteredOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [activeFilter, setActiveFilter] = useState<FilterType>('all');
  const [showStatsBar, setShowStatsBar] = useState(false);
  const [showCreateOrder, setShowCreateOrder] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedOrders, setSelectedOrders] = useState<string[]>([]);

  // Funciones para manejar checkboxes (mantener las existentes)
  const handleOrderSelect = useCallback((orderId: string, isChecked: boolean) => {
    setSelectedOrders(prev => {
      if (isChecked) {
        return [...prev, orderId];
      } else {
        return prev.filter(id => id !== orderId);
      }
    });
  }, []);

  const handleSelectAll = useCallback((isChecked: boolean) => {
    if (isChecked) {
      setSelectedOrders(filteredOrders.map(order => order.orderId));
    } else {
      setSelectedOrders([]);
    }
  }, [filteredOrders]);

  // Variables calculadas para el estado de los checkboxes
  const isAllSelected = selectedOrders.length === filteredOrders.length && filteredOrders.length > 0;
  const isIndeterminate = selectedOrders.length > 0 && selectedOrders.length < filteredOrders.length;

  // NUEVA FUNCIÓN: Manejar la creación de pedido
  const handleCreateOrder = useCallback(async (orderData: OrderData) => {
    setLoading(true);
    try {
      // Transformar los datos al formato de la API
      const apiOrderData = {
        store_id: "chicos_ole", // Ajustar según tu configuración
        currency: orderData.currency,
        source_name: "admin",
        customer: orderData.customer ? {
          email: orderData.customer.email,
          first_name: orderData.customer.first_name,
          last_name: orderData.customer.last_name,
          phone: orderData.customer.phone
        } : undefined,
        line_items: orderData.products.map(product => ({
          title: product.name,
          variant_title: product.variant,
          sku: product.sku,
          quantity: product.quantity,
          price: product.price.toString()
        })),
        tags: orderData.tags.join(','),
        note: orderData.notes,
        financial_status: orderData.is_paid ? 'paid' : 'pending',
        // Calcular totales
        subtotal_price: orderData.products.reduce((sum, p) => sum + (p.price * p.quantity), 0).toString(),
        total_discounts: orderData.discount ? 
          (orderData.discount.type === 'percentage' ? 
            (orderData.products.reduce((sum, p) => sum + (p.price * p.quantity), 0) * (orderData.discount.value / 100)).toString() :
            orderData.discount.value.toString()
          ) : "0.00",
        shipping_lines: orderData.shipping ? [{
          title: orderData.shipping.name,
          price: orderData.shipping.price.toString()
        }] : [],
        tax_lines: [{
          title: "IVA",
          rate: orderData.tax_rate.toString(),
          price: "0.00" // Se calculará en el backend
        }]
      };

      // Calcular total
      const subtotal = parseFloat(apiOrderData.subtotal_price);
      const discount = parseFloat(apiOrderData.total_discounts);
      const shipping = orderData.shipping?.price || 0;
      const tax = (subtotal - discount + shipping) * orderData.tax_rate;
      apiOrderData.total_price = (subtotal - discount + shipping + tax).toString();

      console.log('🚀 Creando pedido:', apiOrderData);

      // Llamar a la API para crear el pedido
      const response = await apiCreateOrder(apiOrderData);
      
      if (response && response.order) {
        // Transformar la respuesta y actualizar la lista
        const transformedOrder = transformApiOrderToOrder(response.order);
        setOrders(prev => [transformedOrder, ...prev]);
        
        addNotification('Pedido creado exitosamente', 'success');
        setShowCreateOrder(false);
        
        // Opcional: Abrir el detalle del nuevo pedido
        setSelectedOrder(transformedOrder);
      } else {
        throw new Error('Respuesta inválida del servidor');
      }

    } catch (error: any) {
      console.error('❌ Error creando pedido:', error);
      addNotification(`Error al crear pedido: ${error.message || 'Error desconocido'}`, 'error');
    } finally {
      setLoading(false);
    }
  }, [addNotification, setSelectedOrder]);

  // Funciones para acciones en lote (mantener las existentes)
  const getSelectedOrdersData = useCallback(() => {
    return filteredOrders.filter(order => selectedOrders.includes(order.orderId));
  }, [filteredOrders, selectedOrders]);

  const handleBulkMarkAsPaid = useCallback(async () => {
    for (const orderId of selectedOrders) {
      await onMarkAsPaid(orderId);
    }
    setSelectedOrders([]);
    addNotification(`${selectedOrders.length} pedidos marcados como pagados`, 'success');
  }, [selectedOrders, onMarkAsPaid, addNotification]);

  const handleBulkPrepare = useCallback(async () => {
    for (const orderId of selectedOrders) {
      await onPrepareOrder(orderId);
    }
    setSelectedOrders([]);
    addNotification(`${selectedOrders.length} pedidos preparados`, 'success');
  }, [selectedOrders, onPrepareOrder, addNotification]);

  const handleBulkExport = useCallback(() => {
    const selectedData = getSelectedOrdersData();
    console.log('Exportando pedidos:', selectedData);
    addNotification(`Exportando ${selectedOrders.length} pedidos`, 'info');
  }, [selectedOrders, getSelectedOrdersData, addNotification]);

  // Cargar pedidos (mantener función existente)
  const loadOrders = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const filters: OrderFilters = {};
      
      if (activeFilter !== 'all') {
        switch (activeFilter) {
          case 'unprepared':
            filters.preparation_status = 'unprepared';
            break;
          case 'unpaid':
            filters.payment_status = 'pending';
            break;
          case 'open':
            filters.fulfillment_status = 'unfulfilled';
            break;
          case 'archived':
            filters.status = 'fulfilled';
            break;
        }
      }

      if (searchTerm.trim()) {
        filters.search = searchTerm.trim();
      }

      console.log('🔍 Cargando pedidos con filtros:', filters);
      const response = await apiGetOrders(filters);
      
      if (response && response.orders && Array.isArray(response.orders)) {
        const transformedOrders = response.orders
          .filter(order => order)
          .map(order => {
            try {
              return transformApiOrderToOrder(order);
            } catch (error) {
              console.warn('⚠ Error transformando pedido:', order, error);
              return {
                id: order?.name || order?.order_number || 'N/A',
                orderId: order?.order_id || order?.id || 'unknown',
                date: 'Fecha no disponible',
                customer: 'Cliente desconocido',
                channel: 'Canal desconocido',
                total: 0,
                paymentStatus: 'pending' as const,
                fulfillmentStatus: 'unfulfilled' as const,
                items: 0,
                deliveryMethod: 'Pendiente',
                tags: [],
                products: []
              };
            }
          });
        
        setOrders(transformedOrders);
        console.log('✅ Pedidos cargados:', transformedOrders.length);
      } else {
        throw new Error('Formato de respuesta inválido o sin pedidos');
      }
      
    } catch (error: any) {
      console.error('⚠ Error cargando pedidos:', error);
      setError('Error cargando pedidos. Usando datos de ejemplo.');
      addNotification('Error cargando pedidos. Mostrando datos de ejemplo.', 'error');
      
      // Datos de ejemplo si falla la API
      const mockOrders: Order[] = [
        {
          id: 'ORD-001',
          orderId: 'ORD-001',
          date: new Date().toISOString(),
          customer: 'Juan Pérez',
          channel: 'Tienda Online',
          total: 1250.00,
          paymentStatus: 'paid',
          fulfillmentStatus: 'unfulfilled',
          items: 3,
          deliveryMethod: 'Envío estándar',
          tags: ['urgente', 'vip'],
          products: [
            { name: 'Producto A', variant: 'Talla M', sku: 'SKU-001', price: 500, quantity: 2 },
            { name: 'Producto B', variant: 'Color Azul', sku: 'SKU-002', price: 250, quantity: 1 }
          ]
        }
      ];
      setOrders(mockOrders);
      
    } finally {
      setLoading(false);
    }
  }, [activeFilter, searchTerm, addNotification]);

  // Filtrar pedidos localmente
  useEffect(() => {
    let filtered = [...orders];
    
    if (searchTerm.trim()) {
      const term = searchTerm.toLowerCase();
      filtered = filtered.filter(order => 
        order.id.toLowerCase().includes(term) ||
        order.customer.toLowerCase().includes(term) ||
        order.orderId.toLowerCase().includes(term)
      );
    }
    
    setFilteredOrders(filtered);
  }, [orders, searchTerm]);

  // Cargar datos al montar o cambiar filtros
  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  // Funciones auxiliares (mantener las existentes)
  const getPaymentStatusBadge = (status: string) => {
    switch (status) {
      case 'paid':
        return <span className="inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-green-100 text-green-800">Pagado</span>;
      case 'pending':
        return <span className="inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-yellow-100 text-yellow-800">Pendiente</span>;
      case 'refunded':
        return <span className="inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-red-100 text-red-800">Reembolsado</span>;
      default:
        return <span className="inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-gray-100 text-gray-800">Desconocido</span>;
    }
  };

  const getFulfillmentStatusBadge = (status: string) => {
    switch (status) {
      case 'fulfilled':
        return <span className="inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-green-100 text-green-800">Preparado</span>;
      case 'unfulfilled':
        return <span className="inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-yellow-100 text-yellow-800">No Preparado</span>;
      case 'partial':
        return <span className="inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-blue-100 text-blue-800">Parcialmente preparado</span>;
      default:
        return <span className="inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-gray-100 text-gray-800">Desconocido</span>;
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('es-ES', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    });
  };

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('es-MX', {
      style: 'currency',
      currency: 'MXN'
    }).format(price);
  };

  // Componentes internos (mantener los existentes con una pequeña actualización)
  const StatsBar = () => {
    if (!showStatsBar) return null;

    return (
      <div className="bg-white border-b border-gray-200 px-4 py-3">
        <div className="flex items-center justify-between mb-2">
          <h3 className="text-sm font-medium">Estadísticas</h3>
          <button 
            onClick={() => setShowStatsBar(false)}
            className="text-gray-400 hover:text-gray-600"
          >
            <X size={16} />
          </button>
        </div>
        <div className="grid grid-cols-6 gap-4 text-center">
          <div>
            <div className="text-lg font-bold">{stats.today}</div>
            <div className="text-xs text-gray-600">Hoy</div>
          </div>
          <div>
            <div className="text-lg font-bold">{stats.orders}</div>
            <div className="text-xs text-gray-600">Pedidos</div>
          </div>
          <div>
            <div className="text-lg font-bold">{stats.items}</div>
            <div className="text-xs text-gray-600">Artículos</div>
          </div>
          <div>
            <div className="text-lg font-bold">{stats.returns}</div>
            <div className="text-xs text-gray-600">Devoluciones</div>
          </div>
          <div>
            <div className="text-lg font-bold">{stats.prepared}</div>
            <div className="text-xs text-gray-600">Preparados</div>
          </div>
          <div>
            <div className="text-lg font-bold">{stats.delivered}</div>
            <div className="text-xs text-gray-600">Entregados</div>
          </div>
        </div>
      </div>
    );
  };

  // Filtros de pedidos
  const OrderFilters = () => (
    <div className="bg-white border-b border-gray-200 px-4 py-2 content-module mt-5">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-1">
          {[
            { key: 'all', label: 'Todos', count: orders.length },
            { key: 'unprepared', label: 'Sin preparar', count: orders.filter(o => o.fulfillmentStatus === 'unfulfilled').length },
            { key: 'unpaid', label: 'Sin pagar', count: orders.filter(o => o.paymentStatus === 'pending').length },
            { key: 'open', label: 'Abiertos', count: orders.filter(o => o.fulfillmentStatus === 'unfulfilled').length },
            { key: 'archived', label: 'Archivados', count: orders.filter(o => o.fulfillmentStatus === 'fulfilled').length }
          ].map((filter) => (
            <button
              key={filter.key}
              onClick={() => setActiveFilter(filter.key as FilterType)}
              className={`px-3 py-1 text-xs rounded-md transition-colors ${
                activeFilter === filter.key
                  ? 'bg-gray-800 text-white bg-button-custom'
                  : 'text-gray-600 hover:bg-gray-100'
              }`}
            >
              {filter.label} ({filter.count})
            </button>
          ))}
        </div>
        
        {/* Buscador */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={16} />
          <input
            type="text"
            placeholder="Buscar pedidos..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10 pr-4 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:border-blue-500"
          />
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex-1 bg-gray-50 rounded-xl">
      {/* Header del módulo */}
      <div className="bg-white border-gray-200 px-4 py-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <h1 className="text-lg font-semibold">Pedidos</h1>
            <select className="border border-gray-300 rounded-md px-2 py-1 text-xs">
              <option>Todas las sucursales</option>
              <option>Principal</option>
              <option>Shop Location</option>
            </select>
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
              className="flex items-center space-x-1 px-3 py-1.5 text-xs border border-gray-300 rounded-md hover:bg-gray-50"
              onClick={() => setShowStatsBar(!showStatsBar)}
              disabled={loading}
            >
              <MoreHorizontal size={12} />
              <span>Más acciones</span>
            </button>
            
            <button 
              className="flex items-center space-x-1 px-3 py-1.5 text-xs bg-gray-800 text-white rounded-md hover:bg-gray-900"
              onClick={() => setShowCreateOrder(true)}
              disabled={loading}
            >
              <Plus size={12} />
              <span className="font-bold">Crear pedido</span>
            </button>
          </div>
        </div>
      </div>

      {/* Barra de estadísticas */}
      <StatsBar />

      {/* Filtros */}
      <OrderFilters />

      {/* Barra de acciones para elementos seleccionados */}
      {selectedOrders.length > 0 && (
        <div className="bg-blue-50 border border-blue-200 px-4 py-3 flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <span className="text-sm font-medium text-blue-900">
              {selectedOrders.length} pedido(s) seleccionado(s)
            </span>
            <button
              onClick={() => setSelectedOrders([])}
              className="text-blue-600 hover:text-blue-800 text-sm"
            >
              Deseleccionar todos
            </button>
          </div>
          <div className="flex items-center space-x-2">
            <button 
              onClick={handleBulkMarkAsPaid}
              className="bg-blue-600 text-white px-3 py-1 rounded text-sm hover:bg-blue-700"
            >
              Marcar como pagados
            </button>
            <button 
              onClick={handleBulkPrepare}
              className="bg-green-600 text-white px-3 py-1 rounded text-sm hover:bg-green-700"
            >
              Preparar pedidos
            </button>
            <button 
              onClick={handleBulkExport}
              className="bg-gray-600 text-white px-3 py-1 rounded text-sm hover:bg-gray-700"
            >
              Exportar seleccionados
            </button>
          </div>
        </div>
      )}

      {/* Contenido principal */}
      <div className="p-4">
        {error && (
          <div className="mb-4 p-3 bg-yellow-50 border border-yellow-200 rounded-md">
            <div className="flex items-center space-x-2">
              <AlertCircle size={16} className="text-yellow-600" />
              <span className="text-yellow-800 text-sm">{error}</span>
            </div>
          </div>
        )}

        {loading ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="animate-spin" size={24} />
            <span className="ml-2 text-gray-600">Cargando pedidos...</span>
          </div>
        ) : filteredOrders.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            <Package size={48} className="mx-auto mb-4 text-gray-300" />
            <p className="text-sm">No se encontraron pedidos.</p>
            <p className="text-xs">Intenta ajustar los filtros o crear un nuevo pedido.</p>
          </div>
        ) : (
          <div className="bg-white rounded-md border border-gray-200 overflow-hidden">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-3 text-left">
                    <input
                      type="checkbox"
                      checked={isAllSelected}
                      ref={(el) => {
                        if (el) el.indeterminate = isIndeterminate;
                      }}
                      onChange={(e) => handleSelectAll(e.target.checked)}
                      className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                    />
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Pedido</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Fecha</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Cliente</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Canal</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Total</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Estado Pago</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Estado Entrega</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Elementos</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Entrega</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Etiquetas</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {filteredOrders.map((order) => (
                  <tr key={order.id} className="hover:bg-gray-50">
                    <td className="px-4 py-1">
                      <input
                        type="checkbox"
                        checked={selectedOrders.includes(order.orderId)}
                        onChange={(e) => handleOrderSelect(order.orderId, e.target.checked)}
                        value={order.orderId}
                        className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                      />
                    </td>
                    <td className="px-4 py-1 text-xs">
                      <div className="font-medium text-blue-600 cursor-pointer hover:underline" 
                           onClick={() => setSelectedOrder(order)}>
                        {order.id}
                      </div>
                    </td>
                    <td className="px-4 py-1 text-xs text-gray-500">
                      {formatDate(order.date)}
                    </td>
                    <td className="px-4 py-1 text-xs text-gray-900">
                      {order.customer}
                    </td>
                    <td className="px-4 py-1 text-xs text-gray-500">
                      {order.channel}
                    </td>
                    <td className="px-4 py-1 text-xs font-medium text-gray-900">
                      {formatPrice(order.total)}
                    </td>
                    <td className="px-4 py-1 text-xs">
                      {getPaymentStatusBadge(order.paymentStatus)}
                    </td>
                    <td className="px-4 py-1 text-xs">
                      {getFulfillmentStatusBadge(order.fulfillmentStatus)}
                    </td>
                    <td className="px-4 py-1 text-xs text-gray-500">
                      {order.items} elementos
                    </td>
                    <td className="px-4 py-1 text-xs text-gray-500">
                      {order.deliveryMethod}
                    </td>
                    <td className="px-4 py-1 text-xs">
                      <div className="flex flex-wrap gap-1">
                        {order.tags.length === 0 ? (
                          <span className="text-gray-400 text-xs">-</span>
                        ) : order.tags.length <= 1 ? (
                          order.tags.map((tag, index) => (
                            <span key={index} className="bg-gray-100 text-gray-800 px-1 py-0.5 rounded text-xs truncate max-w-16">
                              {tag}
                            </span>
                          ))
                        ) : (
                          <>
                            <span className="bg-gray-100 text-gray-800 px-1 py-0.5 rounded text-xs truncate max-w-12">
                              {order.tags[0].substring(0, 8)}...
                            </span>
                            <span 
                              className="bg-gray-200 text-gray-600 px-1 py-0.5 rounded text-xs cursor-help"
                              title={order.tags.join(', ')}
                            >
                              +{order.tags.length - 1}
                            </span>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* NUEVO: Modal de crear pedido */}
      <CreateOrderModal
        isOpen={showCreateOrder}
        onClose={() => setShowCreateOrder(false)}
        onSubmit={handleCreateOrder}
        addNotification={addNotification}
      />
    </div>
  );
};

export default OrdersView;