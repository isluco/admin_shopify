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

// Interfaces TypeScript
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
  // Estados principales
  const [orders, setOrders] = useState<Order[]>([]);
  const [filteredOrders, setFilteredOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [activeFilter, setActiveFilter] = useState<FilterType>('all');
  const [showStatsBar, setShowStatsBar] = useState(false);
  const [showCreateOrder, setShowCreateOrder] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  // ✅ Estado para checkboxes - DENTRO del componente
  const [selectedOrders, setSelectedOrders] = useState<string[]>([]);

  // ✅ Funciones para manejar checkboxes - ANTES del return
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

  // ✅ Variables calculadas para el estado de los checkboxes
  const isAllSelected = selectedOrders.length === filteredOrders.length && filteredOrders.length > 0;
  const isIndeterminate = selectedOrders.length > 0 && selectedOrders.length < filteredOrders.length;

  // ✅ Funciones para acciones en lote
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

  // Cargar pedidos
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

  // Función para obtener badge de estado de pago
  const getPaymentStatusBadge = (status: string) => {
    switch (status) {
      case 'paid':
        return <span className="inline-flex px-2 text-xs font-semibold rounded-md bg-green-100 text-green-800">Pagado</span>;
      case 'pending':
        return <span className="inline-flex px-2 text-xs font-semibold rounded-md bg-yellow-100 text-yellow-800">Pendiente</span>;
      case 'refunded':
        return <span className="inline-flex px-2 text-xs font-semibold rounded-md bg-red-100 text-red-800">Reembolsado</span>;
      default:
        return <span className="inline-flex px-2 text-xs font-semibold rounded-md bg-gray-100 text-gray-800">Desconocido</span>;
    }
  };

  // Función para obtener badge de estado de cumplimiento
  const getFulfillmentStatusBadge = (status: string) => {
    switch (status) {
      case 'fulfilled':
        return <span className="inline-flex px-2 text-xs font-semibold rounded-md bg-green-100 text-green-800">Preparado</span>;
      case 'unfulfilled':
        return <span className="inline-flex px-2 text-xs font-semibold rounded-md bg-yellow-100 text-yellow-800">No Preparado</span>;
      case 'partial':
        return <span className="inline-flex px-2 text-xs font-semibold rounded-md bg-blue-100 text-blue-800">Parcialmente preparado</span>;
      default:
        return <span className="inline-flex px-2 text-xs font-semibold rounded-md bg-gray-100 text-gray-800">Desconocido</span>;
    }
  };

  // Formatear fecha
  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('es-ES', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    });
  };

  // Formatear precio
  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('es-MX', {
      style: 'currency',
      currency: 'MXN'
    }).format(price);
  };

  // Barra de estadísticas
  const StatsBar = () => {
    if (!showStatsBar) return null;

    const stats = {
      today: orders.filter(o => new Date(o.date).toDateString() === new Date().toDateString()).length,
      orders: orders.length,
      items: orders.reduce((sum, order) => sum + order.items, 0),
      returns: 0,
      prepared: orders.filter(o => o.fulfillmentStatus === 'fulfilled').length,
      delivered: orders.filter(o => o.fulfillmentStatus === 'fulfilled').length
    };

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
        <div className="grid bg-white rounded-md p-2  grid-cols-6 gap-4 text-center">
          <div className="border-l border-gray-200">
            <div className="text-lg font-bold">{stats.today}</div>
            <div className="text-xs text-gray-600">Hoy</div>
          </div>
          <div className="border-l border-gray-200">
            <div className="text-lg font-bold">{stats.orders}</div>
            <div className="text-xs text-gray-600">Pedidos</div>
          </div>
          <div className="border-l border-gray-200">
            <div className="text-lg font-bold">{stats.items}</div>
            <div className="text-xs text-gray-600">Artículos</div>
          </div>
          <div className="border-l border-gray-200">
            <div className="text-lg font-bold">{stats.returns}</div>
            <div className="text-xs text-gray-600">Devoluciones</div>
          </div>
          <div className="border-l border-gray-200">
            <div className="text-lg font-bold">{stats.prepared}</div>
            <div className="text-xs text-gray-600">Preparados</div>
          </div>
          <div className="border-l border-gray-200">
            <div className="text-lg font-bold">{stats.delivered}</div>
            <div className="text-xs text-gray-600">Entregados</div>
          </div>
        </div>
      </div>
    );
  };

  // Filtros de pedidos
  const OrderFilters = () => (
    <div className="bg-white px-4 py-2 content-module mx-4 mt-5">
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
            <h1 className="text-lg font-semibold w-30">
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16">
                <path fillRule="evenodd" d="M4.976 1.5a2.75 2.75 0 0 0-2.72 2.347l-.662 4.46a9 9 0 0 0-.094 1.282v1.661a3.25 3.25 0 0 0 3.25 3.25h6.5a3.25 3.25 0 0 0 3.25-3.25v-1.66q0-.645-.095-1.283l-.66-4.46a2.75 2.75 0 0 0-2.72-2.347h-6.05Zm-1.237 2.567a1.25 1.25 0 0 1 1.237-1.067h6.048c.62 0 1.146.454 1.237 1.067l.583 3.933h-2.484c-.538 0-1.015.344-1.185.855l-.159.474a.25.25 0 0 1-.237.171h-1.558a.25.25 0 0 1-.237-.17l-.159-.475a1.25 1.25 0 0 0-1.185-.855h-2.484zm-.738 5.433-.001.09v1.66c0 .966.784 1.75 1.75 1.75h6.5a1.75 1.75 0 0 0 1.75-1.75v-1.75h-2.46l-.1.303a1.75 1.75 0 0 1-1.66 1.197h-1.56a1.75 1.75 0 0 1-1.66-1.197l-.1-.303h-2.46Z"></path>
              </svg>
                Pedidos
              </h1>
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
        <div className="bg-gray-50 mx-4 px-4 py-3 flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <span className="text-sm font-medium text-black-900">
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
              className="bg-black text-white px-3 py-1 rounded text-sm hover:bg-blue-700"
            >
              Imprimir notas de entrega
            </button>
            <button 
              onClick={handleBulkPrepare}
              className="bg-black text-white px-3 py-1 rounded text-sm hover:bg-blue-700">
              Marcar como preparado
            </button>

            <button className="bg-black text-white px-3 py-1 rounded text-sm hover:bg-green-700">
              Capturar pagos
            </button>
         
         {/*   
            <button className="bg-green-600 text-white px-3 py-1 rounded text-sm hover:bg-green-700">
              Solicitar preparación de pedidos
            </button>

            <button className="bg-green-600 text-white px-3 py-1 rounded text-sm hover:bg-green-700">
              Cancelar solicitudes de preparacion de pedidos
            </button>

            <button className="bg-green-600 text-white px-3 py-1 rounded text-sm hover:bg-green-700">
              Marcar como no preparado
            </button>

            <button className="bg-green-600 text-white px-3 py-1 rounded text-sm hover:bg-green-700">
              Cambiar sucursal de preparación de pedidos
            </button>

            <button className="bg-green-600 text-white px-3 py-1 rounded text-sm hover:bg-green-700">
              Archivar pedidos
            </button>
            <button className="bg-green-600 text-white px-3 py-1 rounded text-sm hover:bg-green-700">
              Desarchivar pedidos
            </button>

            <button className="bg-green-600 text-white px-3 py-1 rounded text-sm hover:bg-green-700">
              Cancelar pedidos
            </button>

            <button className="bg-green-600 text-white px-3 py-1 rounded text-sm hover:bg-green-700">
              Agregar etiquetas
            </button>

            <button className="bg-green-600 text-white px-3 py-1 rounded text-sm hover:bg-green-700">
              Eliminar etiquetas
            </button>



            <button 
              onClick={handleBulkExport}
              className="bg-gray-600 text-white px-3 py-1 rounded text-sm hover:bg-gray-700"
            >
              Exportar seleccionados
            </button>


            */}
          </div>
        </div>
      )}

      {/* Contenido principal */}
      <div className="px-4">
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
                  <th className="px-4 py-2 text-left">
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
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Pedido</th>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Fecha</th>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Cliente</th>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Canal</th>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Total</th>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Estado Pago</th>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Estado Entrega</th>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Elementos</th>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Entrega</th>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Etiquetas</th>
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
                            <span key={index} className="bg-gray-100 text-gray-800 px-1 py-0.5 rounded-md text-xs truncate max-w-16">
                              {tag}
                            </span>
                          ))
                        ) : (
                          <>
                            <span className="bg-gray-100 text-gray-800 px-1 py-0.5 rounded-md text-xs truncate max-w-12">
                              {order.tags[0].substring(0, 8)}...
                            </span>
                            <span 
                              className="bg-gray-200 text-gray-600 px-1 py-0.5 rounded-md text-xs cursor-help"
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

      {/* Modal de crear pedido placeholder */}
      {showCreateOrder && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-md max-w-4xl w-full max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-4 border-b border-gray-200">
              <h2 className="text-lg font-semibold">Crear pedido</h2>
              <button onClick={() => setShowCreateOrder(false)}>
                <X size={16} />
              </button>
            </div>
            <div className="p-4">
              <p className="text-gray-600 text-xs">Modal de crear pedido - Por implementar completamente</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default OrdersView;