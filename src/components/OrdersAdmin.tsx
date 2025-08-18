'use client';

import React, { useState, useEffect, useCallback } from 'react';
import OrderDetailModal from './OrderDetailModal';
import APIKeysView from './APIKeysView';
import { 
  Search, 
  Bell, 
  User, 
  ChevronDown, 
  MoreHorizontal, 
  Download, 
  Plus,
  Filter,
  Package,
  ShoppingCart,
  Users,
  BarChart3,
  Settings,
  Home,
  FileText,
  Truck,
  CreditCard,
  Store,
  Gift,
  Tag,
  TrendingUp,
  Calendar,
  Eye,
  Edit,
  X,
  CheckCircle,
  Clock,
  AlertCircle,
  Loader2,
  Shield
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

type FilterType = 'all' | 'unprepared' | 'unpaid' | 'open' | 'archived';
type ViewType = 'home' | 'orders' | 'api-keys';

// Interface para manejar mensajes de notificación
interface NotificationMessage {
  id: string;
  text: string;
  type: 'success' | 'error' | 'info';
  timestamp: number;
}

const OrdersAdmin: React.FC = () => {
  // Estados principales
  const [currentView, setCurrentView] = useState<ViewType>('orders');
  const [orders, setOrders] = useState<Order[]>([]);
  const [filteredOrders, setFilteredOrders] = useState<Order[]>([]);
  const [selectedOrders, setSelectedOrders] = useState<string[]>([]);
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [activeFilter, setActiveFilter] = useState<FilterType>('all');
  const [showStatsBar, setShowStatsBar] = useState<boolean>(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(false);
  const [showHelp, setShowHelp] = useState<boolean>(false);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [showCreateOrder, setShowCreateOrder] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>('');

  // ✨ NUEVOS ESTADOS PARA LOADING POR ORDEN Y NOTIFICACIONES
  const [loadingOrders, setLoadingOrders] = useState<Set<string>>(new Set());
  const [notifications, setNotifications] = useState<NotificationMessage[]>([]);

  // ✨ FUNCIONES PARA MANEJAR LOADING POR ORDEN
  const setOrderLoading = useCallback((orderId: string, isLoading: boolean) => {
    setLoadingOrders(prev => {
      const newSet = new Set(prev);
      if (isLoading) {
        newSet.add(orderId);
      } else {
        newSet.delete(orderId);
      }
      return newSet;
    });
  }, []);

  const isOrderLoading = useCallback((orderId: string) => {
    return loadingOrders.has(orderId);
  }, [loadingOrders]);

  // ✨ FUNCIONES PARA MANEJAR NOTIFICACIONES
  const addNotification = useCallback((text: string, type: 'success' | 'error' | 'info') => {
    const notification: NotificationMessage = {
      id: `${Date.now()}-${Math.random()}`,
      text,
      type,
      timestamp: Date.now()
    };

    setNotifications(prev => [...prev, notification]);

    // Auto-remover después de 5 segundos
    setTimeout(() => {
      setNotifications(prev => prev.filter(n => n.id !== notification.id));
    }, 5000);
  }, []);

  const removeNotification = useCallback((id: string) => {
    setNotifications(prev => prev.filter(n => n.id !== id));
  }, []);

  // ✨ FUNCIÓN PARA ACTUALIZAR UN ORDEN ESPECÍFICO EN EL GRID
  const updateOrderInGrid = useCallback((updatedOrderData: any) => {
    setOrders(prevOrders => {
      return prevOrders.map(order => {
        if (order.orderId === updatedOrderData.order_id) {
          // Transformar la respuesta de la API y mantener otros campos
          const transformedOrder = transformApiOrderToOrder(updatedOrderData);
          return {
            ...order,
            ...transformedOrder
          };
        }
        return order;
      });
    });
  }, []);

  // Cargar pedidos desde la API (función existente sin cambios)
  const loadOrders = async () => {
    try {
      setLoading(true);
      setError('');
      
      const filters: OrderFilters = {
        page: 1,
        limit: 50
      };

      if (activeFilter !== 'all') {
        switch (activeFilter) {
          case 'unprepared':
            filters.status = 'unfulfilled';
            break;
          case 'unpaid':
            filters.status = 'pending';
            break;
          case 'open':
            filters.status = 'open';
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
              console.warn('❌ Error transformando pedido:', order, error);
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
      
    } catch (error) {
      console.error('❌ Error cargando pedidos:', error);
      setError('Error cargando pedidos. Verificando datos de ejemplo...');
      
      // Fallback a datos de ejemplo
      const sampleOrders: Order[] = [
        {
          id: '#1027',
          orderId: '10929018-0d75-4243-80b1-4be0246e5961',
          date: '14 ago 2025, 18:09',
          customer: 'Cliente Pago Rechazado',
          channel: 'Link de Pago',
          total: 42440.00,
          paymentStatus: 'pending',
          fulfillmentStatus: 'unfulfilled',
          items: 3,
          deliveryMethod: 'Pendiente',
          tags: ['payment_failed', 'gaming_products'],
          products: [
            { name: 'Laptop Gaming ASUS ROG', variant: 'RTX 4060', sku: 'ASUS-ROG-RTX4060-001', price: 30000.00, quantity: 1 }
          ]
        },
        {
          id: '#1026',
          orderId: 'ORD-002', 
          date: '14 ago 2025, 17:59',
          customer: 'Cliente Anónimo',
          channel: 'Link de Pago',
          total: 42440.00,
          paymentStatus: 'paid',
          fulfillmentStatus: 'unfulfilled',
          items: 3,
          deliveryMethod: 'Pendiente',
          tags: ['paid_order', 'gaming_products'],
          products: [
            { name: 'Laptop Gaming ASUS ROG', variant: 'RTX 4060', sku: 'ASUS-ROG-RTX4060-001', price: 30000.00, quantity: 1 },
            { name: 'Mouse Gaming Razer', variant: 'RGB', sku: 'RAZER-DA-RGB-001', price: 2000.00, quantity: 2 }
          ]
        }
      ];
      setOrders(sampleOrders);
    } finally {
      setLoading(false);
    }
  };

  // Abrir detalle de pedido (función existente sin cambios)
  const openOrderDetail = async (order: Order) => {
    try {
      setLoading(true);
      
      console.log('🔍 Obteniendo detalle del pedido:', order.orderId);
      const response = await apiGetOrderDetail(order.orderId);
      
      if (response && response.order) {
        const detailedOrder = transformApiOrderToOrder(response.order);
        setSelectedOrder(detailedOrder);
      } else {
        setSelectedOrder(order);
      }
      
    } catch (error) {
      console.error('❌ Error obteniendo detalle:', error);
      setSelectedOrder(order);
    } finally {
      setLoading(false);
    }
  };

  // Preparar pedido (función existente sin cambios)
  const prepareOrder = async (order: Order) => {
    const orderId = order.orderId;
    
    // Activar loader específico para este pedido
    setOrderLoading(orderId, true);

    try {
      console.log('💳 Marcando pedido como pagado:', orderId);
      
      // Datos de pago
      const prepareData = {
        staff_id: "staff_12345",
        staff_name: "Juan Pérez",
        completion_notes: "Pedido empacado correctamente. Todos los productos verificados."
      };

      // Llamar a la API
      const response = await apiPrepareOrder(orderId, prepareData);
      
      console.log('✅ Respuesta de marcar como pagado:', response);

      if (response.success) {
        // ✨ Actualizar el pedido específico en el grid
        if (response.order) {
          updateOrderInGrid(response.order);
        }

        // ✨ Mostrar mensaje de éxito
        addNotification(response.message || 'Pedido marcado como preparado exitosamente', 'success');

        console.log('🎉 Pedido actualizado en el grid');
        loadOrders();
        openOrderDetail(order)
      } else {
        throw new Error(response.error || 'Error desconocido');
      }

    } catch (error: any) {
      console.error('❌ Error marcando pedido como preparado:', error);
      
      // ✨ Mostrar mensaje de error
      addNotification(
        `Error al marcar como preparado: ${error.error || 'Error desconocido'}`, 
        'error'
      );
    } finally {
      // ✨ Desactivar loader específico para este pedido
      setOrderLoading(orderId, false);
    }
  };

  // ✨ FUNCIÓN MEJORADA PARA MARCAR COMO PAGADO CON LOADER Y ACTUALIZACIÓN
  const markAsPaid = async (order: Order) => {
    const orderId = order.orderId;
    
    // Activar loader específico para este pedido
    setOrderLoading(orderId, true);

    try {
      console.log('💳 Marcando pedido como pagado:', orderId);
      
      // Datos de pago
      const paymentData = {
        payment_method: "stripe",
        payment_amount: order.total.toString(),
        payment_reference: `ref_${Date.now()}`,
        staff_name: "Admin User",
        payment_notes: "Pago procesado desde admin"
      };

      // Llamar a la API
      const response = await apiMarkOrderPaid(orderId, paymentData);
      
      console.log('✅ Respuesta de marcar como pagado:', response);

      if (response.success) {
        // ✨ Actualizar el pedido específico en el grid
        if (response.order) {
          updateOrderInGrid(response.order);
        }

        // ✨ Mostrar mensaje de éxito
        addNotification(response.message || 'Pedido marcado como pagado exitosamente', 'success');

        console.log('🎉 Pedido actualizado en el grid');
      } else {
        throw new Error(response.message || 'Error desconocido');
      }

    } catch (error: any) {
      console.error('❌ Error marcando pedido como pagado:', error);
      
      // ✨ Mostrar mensaje de error
      addNotification(
        `Error al marcar como pagado: ${error.message || 'Error desconocido'}`, 
        'error'
      );
    } finally {
      // ✨ Desactivar loader específico para este pedido
      setOrderLoading(orderId, false);
    }
  };

  // Efectos (sin cambios)
  useEffect(() => {
    loadOrders();
  }, [activeFilter, searchTerm]);

  useEffect(() => {
    setFilteredOrders(orders);
  }, [orders]);

  // Funciones de utilidad para badges - TAMAÑOS REDUCIDOS
  const getPaymentStatusBadge = (status: Order['paymentStatus']): JSX.Element => {
    const styles = {
      paid: 'bg-green-100 text-green-800',
      pending: 'bg-yellow-100 text-yellow-800',
      refunded: 'bg-red-100 text-red-800'
    };
    
    const labels = {
      paid: 'Pagado',
      pending: 'Pendiente',
      refunded: 'Reembolsado'
    };

    return (
      <span className={`px-1.5 py-0.5 rounded text-xs font-medium ${styles[status]}`}>
        {labels[status]}
      </span>
    );
  };

  const getFulfillmentStatusBadge = (status: Order['fulfillmentStatus']): JSX.Element => {
    const styles = {
      fulfilled: 'bg-green-100 text-green-800',
      unfulfilled: 'bg-gray-100 text-gray-800',
      partial: 'bg-yellow-100 text-yellow-800'
    };
    
    const labels = {
      fulfilled: 'Preparado',
      unfulfilled: 'No preparado',
      partial: 'Parcial'
    };

    return (
      <span className={`px-1.5 py-0.5 rounded text-xs font-medium ${styles[status]}`}>
        {labels[status]}
      </span>
    );
  };

  // ✨ COMPONENTE DE NOTIFICACIONES - TAMAÑOS REDUCIDOS
  const NotificationsContainer: React.FC = () => (
    <div className="fixed top-4 right-4 z-50 space-y-2">
      {notifications.map((notification) => (
        <div
          key={notification.id}
          className={`
            max-w-sm p-2 rounded-md shadow-lg border-l-4 transform transition-all duration-300
            ${notification.type === 'success' 
              ? 'bg-green-50 border-green-400 text-green-700'
              : notification.type === 'error'
              ? 'bg-red-50 border-red-400 text-red-700'
              : 'bg-blue-50 border-blue-400 text-blue-700'
            }
          `}
        >
          <div className="flex items-start justify-between">
            <div className="flex items-start space-x-2">
              {notification.type === 'success' && <CheckCircle size={12} className="text-green-500 mt-0.5" />}
              {notification.type === 'error' && <AlertCircle size={12} className="text-red-500 mt-0.5" />}
              {notification.type === 'info' && <Clock size={12} className="text-blue-500 mt-0.5" />}
              <p className="text-xs font-medium">{notification.text}</p>
            </div>
            <button 
              onClick={() => removeNotification(notification.id)}
              className="text-gray-400 hover:text-gray-600 ml-2"
            >
              <X size={10} />
            </button>
          </div>
        </div>
      ))}
    </div>
  );

  // StatsBar - TAMAÑOS REDUCIDOS
  const StatsBar: React.FC = () => (
    <div className="bg-white border-b border-gray-200 p-3">
      <div className="grid grid-cols-6 gap-3">
        <div className="text-center">
          <div className="text-lg font-bold">12</div>
          <div className="text-xs text-gray-600">Pedidos hoy</div>
          <div className="text-xs text-green-600">↑ 8.5%</div>
        </div>
        <div className="text-center">
          <div className="text-lg font-bold">847</div>
          <div className="text-xs text-gray-600">Artículos pedidos</div>
          <div className="text-xs text-green-600">↑ 12.3%</div>
        </div>
        <div className="text-center">
          <div className="text-lg font-bold">2</div>
          <div className="text-xs text-gray-600">Devoluciones</div>
          <div className="text-xs text-red-600">↓ 2.1%</div>
        </div>
        <div className="text-center">
          <div className="text-lg font-bold">89</div>
          <div className="text-xs text-gray-600">Pedidos preparados</div>
          <div className="text-xs text-green-600">↑ 15.2%</div>
        </div>
        <div className="text-center">
          <div className="text-lg font-bold">76</div>
          <div className="text-xs text-gray-600">Pedidos entregados</div>
          <div className="text-xs text-green-600">↑ 9.8%</div>
        </div>
        <div className="text-center">
          <div className="text-lg font-bold">2.3h</div>
          <div className="text-xs text-gray-600">Tiempo preparación</div>
          <div className="text-xs text-green-600">↓ 0.5h</div>
        </div>
      </div>
    </div>
  );

  // Sidebar - TAMAÑOS E ICONOS REDUCIDOS
  const Sidebar: React.FC = () => (
    <div className={`bg-gray-100 text-black transition-all duration-300 ${sidebarCollapsed ? 'w-12' : 'w-56'} min-h-screen`}>
      <div className="p-3 bg-gray-200">
        <div className="flex items-center space-x-2">
          <div className="w-6 h-6 bg-red-600 rounded-md flex items-center justify-center">
            <span className="text-white font-bold text-xs">T1</span>
          </div>
          {!sidebarCollapsed && <span className="font-semibold text-white text-xs">T1 Admin</span>}
        </div>
      </div>
      
      <nav className="pt-2 bg-gray-100">
        <div className="px-2 space-y-1">
          <button 
            onClick={() => setCurrentView('home')}
            className={`flex items-center space-x-2 w-full p-1.5 rounded-md text-xs hover:bg-gray-800 hover:text-white ${currentView === 'home' ? 'bg-gray-600 text-white' : ''}`}
          >
            <Home size={16} />
            {!sidebarCollapsed && <span>Inicio</span>}
          </button>
          <div className="space-y-0.5">
            <button 
              onClick={() => setCurrentView('api-keys')}
              className={`flex items-center space-x-2 w-full p-1.5 rounded-md text-xs hover:bg-gray-800 hover:text-white ${currentView === 'api-keys' ? 'bg-gray-600 text-white' : ''}`}
            >
              <Shield size={16} />
              {!sidebarCollapsed && <span>API Keys</span>}
            </button>
          </div>
          
          <div className="space-y-0.5">
            <button 
              onClick={() => setCurrentView('orders')}
              className={`flex items-center space-x-2 w-full p-1.5 rounded-md text-xs hover:bg-gray-800 hover:text-white ${currentView === 'orders' ? 'bg-gray-600 text-white' : ''}`}
            >
              <ShoppingCart size={16} />
              {!sidebarCollapsed && <span>Pedidos</span>}
            </button>
            {!sidebarCollapsed && (
              <div className="ml-6 space-y-0.5">
                <button className="block text-xs text-gray-400 hover:text-black py-0.5">Pedidos</button>
                <button className="block text-xs text-gray-400 hover:text-black py-0.5">Borradores</button>
                <button className="block text-xs text-gray-400 hover:text-black py-0.5">Pedidos abandonados</button>
              </div>
            )}
          </div>

          <button className="flex items-center space-x-2 w-full p-1.5 rounded-md text-xs hover:bg-gray-800 hover:text-white">
            <Package size={16} />
            {!sidebarCollapsed && <span>Productos</span>}
          </button>
          
          <button className="flex items-center space-x-2 w-full p-1.5 rounded-md text-xs hover:bg-gray-800 hover:text-white">
            <Users size={16} />
            {!sidebarCollapsed && <span>Clientes</span>}
          </button>
          
          <button className="flex items-center space-x-2 w-full p-1.5 rounded-md text-xs hover:bg-gray-800 hover:text-white">
            <TrendingUp size={16} />
            {!sidebarCollapsed && <span>Marketing</span>}
          </button>
          
          <button className="flex items-center space-x-2 w-full p-1.5 rounded-md text-xs hover:bg-gray-800 hover:text-white">
            <Tag size={16} />
            {!sidebarCollapsed && <span>Descuentos</span>}
          </button>
          
          <button className="flex items-center space-x-2 w-full p-1.5 rounded-md text-xs hover:bg-gray-800 hover:text-white">
            <BarChart3 size={16} />
            {!sidebarCollapsed && <span>Informes</span>}
          </button>
        </div>
        
        <div className="mt-auto p-2">
          <button className="flex items-center space-x-2 w-full p-1.5 rounded-md text-xs hover:bg-gray-800 hover:text-white">
            <Settings size={16} />
            {!sidebarCollapsed && <span>Configuración</span>}
          </button>
        </div>
      </nav>
    </div>
  );

  // TopNavbar - TAMAÑOS REDUCIDOS
  const TopNavbar: React.FC = () => (
    <div className="bg-gray-200 text-white p-2 flex items-center justify-between">
      <div className="flex items-center space-x-50">
        <button 
          onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
          className="p-1 hover:bg-gray-800 bg-black-200 rounded"
        >
          <MoreHorizontal size={16} />
        </button>
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-2 top-1/2 transform -translate-y-1/2 text-gray-400" size={14} />
          <input 
            type="text" 
            placeholder="Buscar" 
            className="w-full text-white pl-8 pr-3 py-2 text-xs rounded-md focus:outline-none focus:ring-2 focus:ring-purple-500 w-full"
          />
        </div>
      </div>
      
      <div className="flex items-center space-x-3">
        
        
        <button 
          onClick={() => setShowHelp(!showHelp)}
          className="p-1.5 hover:bg-black-600 bg-black-200 rounded-md"
        >
          <User size={16} />
        </button>
        <button className="p-1.5 hover:bg-black-200 bg-black-200 rounded-md relative">
          <Bell size={16} />
          <span className="absolute -top-0.5 -right-0.5 bg-red-500 text-xs rounded-full w-4 h-4 flex items-center justify-center">3</span>
        </button>
        
        <div className="flex items-center space-x-2">
          <div className="w-6 h-6 bg-purple-600 rounded-full flex items-center justify-center">
            <span className="text-xs font-bold">BT</span>
          </div>
          <span className="text-xs text-white">bia-technology</span>
        </div>
      </div>
    </div>
  );

  const ErrorBanner: React.FC = () => {
    if (!error) return null;
    
    return (
      <div className="bg-red-50 border-l-4 border-red-400 p-3 mb-3">
        <div className="flex">
          <AlertCircle className="text-red-400" size={14} />
          <div className="ml-2">
            <p className="text-xs text-red-700">{error}</p>
            <button 
              onClick={() => setError('')}
              className="text-xs text-red-600 hover:text-red-800 underline mt-1"
            >
              Cerrar
            </button>
          </div>
        </div>
      </div>
    );
  };

  // HelpPanel - TAMAÑOS REDUCIDOS
  const HelpPanel: React.FC = () => (
    <div className="w-72 bg-white border-l border-gray-200 p-4">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-xs font-medium">Guía de configuración</h3>
        <button onClick={() => setShowHelp(false)}>
          <X size={16} />
        </button>
      </div>
      
      <div className="space-y-3">
        <div className="p-3 bg-blue-50 rounded-md">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-medium">2 de 7 completadas</span>
            <span className="text-xs text-gray-500">28%</span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-1.5">
            <div className="bg-blue-600 h-1.5 rounded-full" style={{ width: '28%' }}></div>
          </div>
        </div>
        
        <div className="space-y-2">
          <div className="flex items-center space-x-2 p-2 hover:bg-gray-50 rounded-md">
            <CheckCircle className="text-green-500" size={14} />
            <span className="text-xs">Configura T1Pagos</span>
          </div>
          
          <div className="flex items-center space-x-2 p-2 hover:bg-gray-50 rounded-md">
            <Clock className="text-gray-400" size={14} />
            <span className="text-xs text-gray-600">Completar configuración de la cuenta</span>
          </div>
        </div>
      </div>
      
      <div className="mt-6">
        <h4 className="font-medium mb-3 text-xs">¿En qué te puedo ayudar?</h4>
        <div className="space-y-2">
          <input 
            type="text" 
            placeholder="Pregunta lo que sea..."
            className="w-full border border-gray-300 rounded-md px-2 py-1.5 text-xs"
          />
        </div>
      </div>
    </div>
  );

  // ✨ COMPONENTE OrdersView - TABLA MÁS COMPACTA
  const OrdersView: React.FC = () => (
    <div className="flex-1 bg-gray-50 rounded-xl">
      {/* Header del módulo - REDUCIDO */}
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
              onClick={() => setShowCreateOrder(true)}
              className="flex items-center space-x-1 px-3 py-1.5 text-xs bg-gray-900 text-white rounded-md hover:bg-gray-800"
              disabled={loading}
            >
              <Plus size={12} />
              <span>Crear pedido</span>
            </button>
          </div>
        </div>
      </div>

      <ErrorBanner />
      {showStatsBar && <StatsBar />}

      

      {/* Tabla de pedidos - MÁS COMPACTA */}
      <div className="p-4">
        <div className="bg-white rounded-md shadow overflow-hidden">
          <div className="px-2 py-1  border-gray-200">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-medium flex items-center">
                {/* Filtros - REDUCIDOS */}
                <div className="bg-white border-gray-200 px px-1 py-1">
                  <div className="flex items-center justify-between ">
                    <div className="flex items-center space-x-2">
                      <div className="flex space-x-1">
                        {[
                          { key: 'all' as FilterType, label: 'Todos' },
                          { key: 'unprepared' as FilterType, label: 'No preparados' },
                          { key: 'unpaid' as FilterType, label: 'Sin pagar' },
                          { key: 'open' as FilterType, label: 'Abiertos' },
                          { key: 'archived' as FilterType, label: 'Archivados' }
                        ].map(filter => (
                          <button
                            key={filter.key}
                            onClick={() => setActiveFilter(filter.key)}
                            disabled={loading}
                            className={`px-2 py-1 rounded-md text-xs font-medium ${
                              activeFilter === filter.key 
                                ? 'bg-gray-900 text-white' 
                                : 'bg-gray-0 text-gray-700 hover:bg-gray-200'
                            } ${loading ? 'opacity-50 cursor-not-allowed' : ''}`}
                          >
                            {filter.label}
                          </button>
                        ))}
                      </div>
                    </div>
                    
                    <div className="relative  ml-10">
                      <Search className="absolute left-2 top-1/2 transform -translate-y-1/2 text-gray-400 " size={14} />
                      <input 
                        type="text" 
                        placeholder="Buscar pedidos..." 
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        disabled={loading}
                        className="pl-7 pr-3 py-1 text-xs border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-purple-500 disabled:opacity-50"
                      />
                    </div>
                  </div>
                </div>



                {loading && <Loader2 className="ml-2 animate-spin" size={12} />}
              </h3>
              <div className="flex items-center space-x-2">
                <button 
                  className="text-xs text-gray-600 hover:text-gray-900 disabled:opacity-50"
                  disabled={loading}
                >
                  Seleccionar todo
                </button>
                <button 
                  className="text-xs text-gray-600 hover:text-gray-900 disabled:opacity-50"
                  disabled={loading}
                >
                  Acciones masivas
                </button>
                <button 
                  onClick={loadOrders}
                  className="text-xs text-purple-600 hover:text-purple-900 disabled:opacity-50"
                  disabled={loading}
                >
                  {loading ? 'Cargando...' : 'Recargar'}
                </button>
              </div>
            </div>
          </div>
          
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200 text-xs">
              <thead className="bg-gray-100">
                <tr>
                  <th className="px-2 py-1 text-left text-xs font-medium text-gray-500 uppercase">
                    <input type="checkbox" className="rounded" disabled={loading} />
                  </th>
                  <th className="px-2 py-1 text-left text-xs font-medium text-gray-500">Pedido</th>
                  <th className="px-2 py-1 text-left text-xs font-medium text-gray-500">Fecha</th>
                  <th className="px-2 py-1 text-left text-xs font-medium text-gray-500">Cliente</th>
                  <th className="px-2 py-1 text-left text-xs font-medium text-gray-500">Canal</th>
                  <th className="px-2 py-1 text-left text-xs font-medium text-gray-500">Total</th>
                  <th className="px-2 py-1 text-left text-xs font-medium text-gray-500">Estado del pago</th>
                  <th className="px-2 py-1 text-left text-xs font-medium text-gray-500">Estado de preparacion del pedido</th>
                  <th className="px-2 py-1 text-left text-xs font-medium text-gray-500">Artículos</th>
                  <th className="px-2 py-1 text-left text-xs font-medium text-gray-500">Estado de la entrega</th>
                  <th className="px-2 py-1 text-left text-xs font-medium text-gray-500">Forma de entrega</th>
                  <th className="px-2 py-1 text-left text-xs font-medium text-gray-500">Etiquetas</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {filteredOrders.length === 0 && loading ? (
                  <tr>
                    <td colSpan={12} className="px-3 py-8 text-center text-gray-500">
                      <Loader2 className="mx-auto animate-spin mb-2" size={16} />
                      <div className="text-xs">Cargando pedidos...</div>
                    </td>
                  </tr>
                ) : filteredOrders.length === 0 ? (
                  <tr>
                    <td colSpan={12} className="px-3 py-8 text-center text-gray-500 text-xs">
                      No se encontraron pedidos
                    </td>
                  </tr>
                ) : (
                  filteredOrders.map((order) => {
                    const orderIsLoading = isOrderLoading(order.orderId);
                    
                    return (
                      <tr key={order.orderId} className={`hover:bg-gray-50 ${orderIsLoading ? 'bg-blue-50' : ''}`}>
                        <td className="px-3 py-1.5 whitespace-nowrap">
                          <input type="checkbox" className="rounded" disabled={loading || orderIsLoading} />
                        </td>
                        <td className="px-3 py-1.5 whitespace-nowrap">
                          <button 
                            onClick={() => openOrderDetail(order)}
                            className="text-purple-600 hover:text-purple-900 font-medium text-xs disabled:opacity-50"
                            disabled={loading || orderIsLoading}
                          >
                            {order.id}
                          </button>
                        </td>
                        <td className="px-3 py-1.5 whitespace-nowrap text-xs text-gray-900">{order.date}</td>
                        <td className="px-3 py-1.5 whitespace-nowrap text-xs text-gray-900 max-w-24 truncate">{order.customer}</td>
                        <td className="px-3 py-1.5 whitespace-nowrap text-xs text-gray-900">{order.channel}</td>
                        <td className="px-3 py-1.5 whitespace-nowrap text-xs text-gray-900">${order.total.toFixed(2)}</td>
                        <td className="px-3 py-1.5 whitespace-nowrap">{getPaymentStatusBadge(order.paymentStatus)}</td>
                        <td className="px-3 py-1.5 whitespace-nowrap">{getFulfillmentStatusBadge(order.fulfillmentStatus)}</td>
                        <td className="px-3 py-1.5 whitespace-nowrap text-xs text-gray-900 text-center">{order.items}</td>
                        <td className="px-3 py-1.5 whitespace-nowrap text-xs text-gray-900 max-w-20 truncate">Seguimiento agregado*</td>
                        <td className="px-3 py-1.5 whitespace-nowrap text-xs text-gray-900 max-w-20 truncate">{order.deliveryMethod}</td>
                        <td className="px-3 py-1.5 whitespace-nowrap max-w-24">
                          <div className="flex flex-wrap gap-0.5">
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
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );

  // Render Principal
  return (
    <div className="flex h-screen bg-gray-100">
      <Sidebar />
      
      <div className="flex-1 flex flex-col">
        <TopNavbar />
        
        <div className="flex flex-1">
          {
            currentView === 'api-keys' ? <APIKeysView addNotification={addNotification} /> : 
            currentView === 'orders' ? <OrdersView /> : (
            <div className="flex-1 p-6">
              <h1 className="text-2xl font-bold mb-6">¡Te damos la bienvenida a T1!</h1>
              <p className="text-gray-600 text-xs">¿Tienes preguntas? 123 1222 1223</p>
              
              {/* Aquí irían las gráficas y paneles del home */}
              <div className="mt-6 grid grid-cols-3 gap-4">
                <div className="bg-white p-4 rounded-md shadow">
                  <h3 className="font-medium mb-2 text-xs">Editar nombre de tienda</h3>
                  <p className="text-xs text-gray-600">Personaliza tu tienda</p>
                </div>
                <div className="bg-white p-4 rounded-md shadow">
                  <h3 className="font-medium mb-2 text-xs">Agregar más productos</h3>
                  <p className="text-xs text-gray-600">Expande tu catálogo</p>
                </div>
                <div className="bg-white p-4 rounded-md shadow">
                  <h3 className="font-medium mb-2 text-xs">Personalizar tema</h3>
                  <p className="text-xs text-gray-600">Diseña tu tienda</p>
                </div>
              </div>
            </div>
          )}
          
          {showHelp && <HelpPanel />}
        </div>
      </div>

      {/* ✨ COMPONENTE DE NOTIFICACIONES */}
      <NotificationsContainer />

      {/* ✨ MODAL DE DETALLE DEL PEDIDO */}
      <OrderDetailModal
        order={selectedOrder}
        isOpen={!!selectedOrder}
        onClose={() => setSelectedOrder(null)}
        onOrderUpdate={updateOrderInGrid}
        onMarkAsPaid={markAsPaid}
        onPrepareOrder={prepareOrder}
        isLoading={loading || (selectedOrder ? isOrderLoading(selectedOrder.orderId) : false)}
      />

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

export default OrdersAdmin;