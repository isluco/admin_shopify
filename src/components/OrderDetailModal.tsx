// ====================================
// OrderDetailModal.tsx - Componente separado
// ====================================

'use client';

import React, { useState, useEffect } from 'react';
import {
  X,
  Package,
  User,
  Calendar,
  CreditCard,
  MapPin,
  Phone,
  Mail,
  Truck,
  Clock,
  CheckCircle,
  AlertCircle,
  Eye,
  Edit,
  Copy,
  ExternalLink,
  Download,
  Plus,
  Minus,
  MoreHorizontal,
  Loader2
} from 'lucide-react';

// Interfaces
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

interface Transaction {
  id: string;
  kind: 'SALE' | 'REFUND' | 'AUTHORIZATION';
  status: 'SUCCESS' | 'PENDING' | 'FAILED';
  amount: number;
  currency: string;
  gateway: string;
  createdAt: string;
  message: string;
}

interface TimelineEvent {
  id: string;
  event: string;
  description: string;
  created_at: string;
  created_by: string;
  metadata?: any;
}

interface OrderDetailModalProps {
  order: Order | null;
  isOpen: boolean;
  onClose: () => void;
  onOrderUpdate?: (updatedOrder: Order) => void;
  onMarkAsPaid?: (order: Order) => Promise<void>;
  onPrepareOrder?: (orderId: string) => Promise<void>;
  isLoading?: boolean;
}

const OrderDetailModal: React.FC<OrderDetailModalProps> = ({
  order,
  isOpen,
  onClose,
  onOrderUpdate,
  onMarkAsPaid,
  onPrepareOrder,
  isLoading = false
}) => {
  // Estados locales
  const [activeTab, setActiveTab] = useState<'details' | 'transactions'>('details');
  const [showEditCustomer, setShowEditCustomer] = useState(false);
  const [showAddNote, setShowAddNote] = useState(false);
  const [newNote, setNewNote] = useState('');
  
  // Estados para datos adicionales (simulados por ahora)
  const [transactions] = useState<Transaction[]>([
    {
      id: '1',
      kind: 'SALE',
      status: 'SUCCESS',
      amount: order?.total || 0,
      currency: 'MXN',
      gateway: 'stripe',
      createdAt: new Date().toISOString(),
      message: 'Payment processed successfully'
    }
  ]);

  const [timeline] = useState<TimelineEvent[]>([
    {
      id: '1',
      event: 'order_created',
      description: 'Pedido creado',
      created_at: new Date().toISOString(),
      created_by: 'System'
    },
    {
      id: '2',
      event: 'payment_pending',
      description: 'Pago pendiente',
      created_at: new Date().toISOString(),
      created_by: 'System'
    }
  ]);

  // No renderizar si no está abierto o no hay orden
  if (!isOpen || !order) return null;

  // Funciones de utilidad
  const formatCurrency = (amount: number, currency = 'MXN') => {
    return new Intl.NumberFormat('es-MX', {
      style: 'currency',
      currency: currency
    }).format(amount);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('es-ES', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    // Aquí podrías agregar una notificación
  };

  const getStatusBadge = (status: string, type: 'payment' | 'fulfillment') => {
    const styles = {
      payment: {
        paid: 'bg-green-100 text-green-800',
        pending: 'bg-yellow-100 text-yellow-800',
        refunded: 'bg-red-100 text-red-800'
      },
      fulfillment: {
        fulfilled: 'bg-green-100 text-green-800',
        unfulfilled: 'bg-gray-100 text-gray-800',
        partial: 'bg-yellow-100 text-yellow-800'
      }
    };

    const labels = {
      payment: {
        paid: 'Pagado',
        pending: 'Pendiente',
        refunded: 'Reembolsado'
      },
      fulfillment: {
        fulfilled: 'Cumplido',
        unfulfilled: 'Sin cumplir',
        partial: 'Parcial'
      }
    };

    return (
      <span className={`px-2 py-1 rounded-full text-xs text-xs ${styles[type][status as keyof typeof styles[typeof type]]}`}>
        {labels[type][status as keyof typeof labels[typeof type]]}
      </span>
    );
  };

  // Componente de Header
  const ModalHeader = () => (
    <div className="flex items-center justify-between p-2 border-b border-gray-200 bg-white">
      <div className="flex items-center space-x-4">
        <div>
          <h2 className="text-sm font-semibold text-gray-900">
            Pedido {order.id}
          </h2>
          <div className="flex items-center space-x-4 mt-1">
            <p className="text-xs text-gray-500">{order.date}</p>
            <button 
              onClick={() => copyToClipboard(order.order_id)}
              className="flex items-center space-x-1 text-xs text-gray-400 hover:text-gray-600"
            >
              <Copy size={12} />
              <span>ID: {order.orderId.slice(0, 8)}...</span>
            </button>
          </div>
        </div>
        
        <div className="flex space-x-2">
          {getStatusBadge(order.paymentStatus, 'payment')}
          {getStatusBadge(order.fulfillmentStatus, 'fulfillment')}
        </div>
      </div>
      
      <div className="flex items-center space-x-2">
        <button className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg">
          <Download size={16} />
        </button>
        <button className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg">
          <ExternalLink size={16} />
        </button>
        <button 
          onClick={onClose}
          className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg"
        >
          <X size={20} />
        </button>
      </div>
    </div>
  );

  // Componente de Tabs
  const TabNavigation = () => (
    <div className="border-b border-gray-200 bg-white">
      <nav className="flex space-x-8 px-6">
        {[
          { key: 'details', label: 'Detalles', icon: Package },
          { key: 'transactions', label: 'Transacciones', icon: CreditCard }
        ].map(tab => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key as any)}
              className={`
                flex items-center space-x-2 py-4 px-1 border-b-2 text-xs text-xs
                ${activeTab === tab.key
                  ? 'border-purple-500 text-purple-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }
              `}
            >
              <Icon size={16} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );

  // Tab de Detalles
  const DetailsTab = () => (
    <div className="grid grid-cols-3 gap-6 p-2">
      {/* Columna 1: Productos y Cronología */}
      <div className="col-span-2 space-y-6">
        {/* Productos */}
        <div className="bg-white rounded-lg border border-gray-200">
          <div className="p-2 border-b border-gray-200">
            <h3 className="text-xs text-gray-900">Productos ({order.items})</h3>
          </div>
          <div className="divide-y divide-gray-200 ">
            {order.products.map((product, index) => (
              <div key={index} className="p-2 flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <div className="w-12 h-12 bg-gray-100 rounded-lg flex items-center justify-center">
                    <Package size={20} className="text-gray-400" />
                  </div>
                  <div>
                    <p className="text-xs text-gray-900">{product.name}</p>
                    {product.variant && (
                      <p className="text-xs text-gray-500">{product.variant}</p>
                    )}
                    {product.sku && (
                      <p className="text-xs text-gray-400">SKU: {product.sku}</p>
                    )}
                  </div>
                </div>
                
                <div className="text-right">
                  <p className="text-xs">{formatCurrency(product.price)} × {product.quantity}</p>
                  <p className="text-xs text-gray-500">
                    {formatCurrency(product.price * product.quantity)}
                  </p>
                </div>
              </div>
            ))}


            <div className="p-2 space-y-2 h-10">
              {order.paymentStatus === 'pending' && onMarkAsPaid && (
                <button 
                  onClick={() => onMarkAsPaid(order)}
                  disabled={isLoading}
                  className="items-center justify-center  px-4 mx-3 float-right bg-gray-600 text-white rounded-lg hover:bg-gray-700 disabled:opacity-50"
                >
                  <span>Marcar como pagado</span>
                </button>
              )}
              
              {order.fulfillmentStatus === 'unfulfilled' && onPrepareOrder && (
                <button 
                  onClick={() => onPrepareOrder(order)}
                  disabled={isLoading}
                  className="flex items-center justify-center   space-x-2 px-4  float-right bg-gray-600 text-white rounded-lg hover:bg-gray-700 disabled:opacity-50"
                >
                  <span>Preparar pedido</span>
                </button>
              )}
              
            </div>



          </div>
        </div>
        <div className="bg-white rounded-lg border border-gray-200">  
          {/* Resumen de totales */}
          <div className="p-2 border-t border-gray-200 bg-gray-50">
            <div className="space-y-2">
              <div className="flex justify-between text-xs">
                <span>Subtotal</span>
                <span>{formatCurrency(order.total * 0.84)}</span>
              </div>
              <div className="flex justify-between text-xs">
                <span>IVA (16%)</span>
                <span>{formatCurrency(order.total * 0.16)}</span>
              </div>
              <div className="flex justify-between text-xs text-lg border-t border-gray-200 pt-2">
                <span>Total</span>
                <span>{formatCurrency(order.total)}</span>
              </div>
            </div>
          </div>



          




        </div>


        {/* Cronología - Ahora aquí debajo de productos */}
        <div className="bg-white rounded-lg border border-gray-200">
          <div className="p-2 border-b border-gray-200">
            <h3 className="text-xs text-gray-900 flex items-center space-x-2">
              <Clock size={16} />
              <span>Cronología del pedido</span>
            </h3>
          </div>
          <div className="p-2">
            <div className="space-y-4">
              {timeline.map((event, index) => (
                <div key={event.id} className="flex items-start space-x-3">
                  <div className="flex-shrink-0">
                    <div className="w-8 h-8 bg-purple-100 rounded-full flex items-center justify-center">
                      <Clock size={16} className="text-purple-600" />
                    </div>
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-xs text-xs text-gray-900">
                      {event.description}
                    </div>
                    <div className="text-xs text-gray-500">
                      {formatDate(event.created_at)} • {event.created_by}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Columna 2: Notas, información del cliente y acciones */}
      <div className="space-y-6">
        {/* Notas - Ahora arriba */}
        <div className="bg-white rounded-lg border border-gray-200">
          <div className="p-2 border-b border-gray-200 flex items-center justify-between">
            <h3 className="text-xs text-gray-900">Notas del pedido</h3>
            <button 
              onClick={() => setShowAddNote(!showAddNote)}
              className="text-xs text-purple-600 hover:text-purple-700"
            >
              <Plus size={16} />
            </button>
          </div>
          <div className="p-2">
            {showAddNote && (
              <div className="mb-4">
                <textarea
                  value={newNote}
                  onChange={(e) => setNewNote(e.target.value)}
                  placeholder="Agregar una nota..."
                  className="w-full p-3 border border-gray-300 rounded-lg resize-none focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                  rows={3}
                />
                <div className="flex justify-end space-x-2 mt-2">
                  <button 
                    onClick={() => setShowAddNote(false)}
                    className="px-3 py-1 text-xs text-gray-600 hover:text-gray-800"
                  >
                    Cancelar
                  </button>
                  <button className="px-3 py-1 text-xs bg-purple-600 text-white rounded hover:bg-purple-700">
                    Guardar
                  </button>
                </div>
              </div>
            )}
            <p className="text-gray-500 text-xs">No hay notas para este pedido.</p>
          </div>
        </div>

        {/* Información del cliente */}
        <div className="bg-white rounded-lg border border-gray-200">
          <div className="p-2 border-b border-gray-200 flex items-center justify-between">
            <h3 className="text-xs text-gray-900">Cliente</h3>
            <button 
              onClick={() => setShowEditCustomer(!showEditCustomer)}
              className="text-gray-400 hover:text-gray-600"
            >
              <Edit size={16} />
            </button>
          </div>
          <div className="p-2 space-y-3">
            <div className="flex items-center space-x-2">
              <User size={16} className="text-gray-400" />
              <span className="text-xs">{order.customer}</span>
            </div>
            <div className="flex items-center space-x-2">
              <Mail size={16} className="text-gray-400" />
              <span className="text-xs">cliente@example.com</span>
            </div>
            <div className="flex items-center space-x-2">
              <Phone size={16} className="text-gray-400" />
              <span className="text-xs">+52 555 123 4567</span>
            </div>
          </div>
        </div>

        {/* Información de envío */}
        <div className="bg-white rounded-lg border border-gray-200">
          <div className="p-2 border-b border-gray-200">
            <h3 className="text-xs text-gray-900">Dirección de envío</h3>
          </div>
          <div className="p-2 space-y-3">
            <div className="flex items-start space-x-2">
              <MapPin size={16} className="text-gray-400 mt-0.5" />
              <div className="text-xs">
                <p>Calle Principal 123</p>
                <p>Col. Centro</p>
                <p>Ciudad de México, CDMX 01000</p>
                <p>México</p>
              </div>
            </div>
            <div className="flex items-center space-x-2">
              <Truck size={16} className="text-gray-400" />
              <span className="text-xs">{order.deliveryMethod}</span>
            </div>
          </div>
        </div>

        {/* Acciones rápidas */}
        <div className="bg-white rounded-lg border border-gray-200">
          <div className="p-2 border-b border-gray-200">
            <h3 className="text-xs text-gray-900">Acciones</h3>
          </div>
          
            <div className="p-2 space-y-2">
              
              <button className="w-full flex items-center justify-center space-x-2 px-4 py-1 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50">
                <Download size={16} />
                <span>Descargar factura</span>
              </button>
              
              <button className="w-full flex items-center justify-center space-x-2 px-4 py-1 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50">
                <MoreHorizontal size={16} />
                <span>Más acciones</span>
              </button>
            </div>

        </div>

        {/* Tags */}
        <div className="bg-white rounded-lg border border-gray-200">
          <div className="p-2 border-b border-gray-200">
            <h3 className="text-xs text-gray-900">Etiquetas</h3>
          </div>
          <div className="p-2">
            <div className="flex flex-wrap gap-2">
              {order.tags.map((tag, index) => (
                <span 
                  key={index}
                  className="bg-gray-100 text-gray-800 px-2 py-1 rounded text-xs"
                >
                  {tag}
                </span>
              ))}
              <button className="bg-gray-100 text-gray-600 px-2 py-1 rounded text-xs hover:bg-gray-200">
                + Agregar etiqueta
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  // También podemos eliminar el TimelineTab ya que no se usa más
  // Tab de Timeline - REMOVIDO

  // Tab de Transacciones
  const TransactionsTab = () => (
    <div className="p-6">
      <div className="bg-white rounded-lg border border-gray-200">
        <div className="p-2 border-b border-gray-200">
          <h3 className="text-xs text-gray-900">Historial de transacciones</h3>
        </div>
        <div className="divide-y divide-gray-200">
          {transactions.map((transaction) => (
            <div key={transaction.id} className="p-2 flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                  transaction.status === 'SUCCESS' 
                    ? 'bg-green-100' 
                    : transaction.status === 'PENDING'
                    ? 'bg-yellow-100'
                    : 'bg-red-100'
                }`}>
                  {transaction.status === 'SUCCESS' && <CheckCircle size={16} className="text-green-600" />}
                  {transaction.status === 'PENDING' && <Clock size={16} className="text-yellow-600" />}
                  {transaction.status === 'FAILED' && <AlertCircle size={16} className="text-red-600" />}
                </div>
                <div>
                  <p className="text-xs text-gray-900">{transaction.kind}</p>
                  <p className="text-xs text-gray-500">
                    {transaction.gateway} • {formatDate(transaction.createdAt)}
                  </p>
                </div>
              </div>
              <div className="text-right">
                <p className="text-xs">{formatCurrency(transaction.amount, transaction.currency)}</p>
                <p className="text-xs text-gray-500">{transaction.status}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-2">
      <div className="bg-white rounded-lg max-w-7xl w-full max-h-[95vh] flex flex-col shadow-xl">
        <ModalHeader />
        <TabNavigation />
        
        <div className="flex-1 overflow-y-auto">
          {activeTab === 'details' && <DetailsTab />}
          {activeTab === 'transactions' && <TransactionsTab />}
        </div>
      </div>
    </div>
  );
};

export default OrderDetailModal;