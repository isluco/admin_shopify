'use client';

import React, { useState, useCallback } from 'react';

// Importar componentes separados
import Sidebar from './layout/Sidebar';
import TopNavbar from './layout/TopNavbar';
import NotificationContainer from './common/NotificationContainer';
import HelpPanel from './layout/HelpPanel';

// Importar vistas
import HomeView from './views/HomeView';
import OrdersView from './views/OrdersView';
import APIKeysView from './views/APIKeysView';
import OrderDetailModal from './OrderDetailModal';

// Importar hooks y tipos
import { useNotifications } from './hooks/useNotifications';
import { useOrderActions } from './hooks/useOrderActions';
import type { ViewType, Order } from './types/admin.types';

const Admin: React.FC = () => {
  // Estados principales del admin
  const [currentView, setCurrentView] = useState<ViewType>('home');
  const [showHelp, setShowHelp] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);

  // Hooks personalizados
  const { notifications, addNotification } = useNotifications();
  const { 
    orderLoadingStates, 
    updateOrderInGrid, 
    markAsPaid, 
    prepareOrder, 
    isOrderLoading 
  } = useOrderActions(addNotification);

  // Función para cambiar vista
  const handleViewChange = useCallback((view: ViewType) => {
    setCurrentView(view);
  }, []);

  // Renderizar vista actual
  const renderCurrentView = () => {
    switch (currentView) {
      case 'home':
        return <HomeView />;
      case 'orders':
        return (
          <OrdersView 
            addNotification={addNotification}
            selectedOrder={selectedOrder}
            setSelectedOrder={setSelectedOrder}
            onOrderUpdate={updateOrderInGrid}
            onMarkAsPaid={markAsPaid}
            onPrepareOrder={prepareOrder}
            isOrderLoading={isOrderLoading}
          />
        );
      case 'api-keys':
        return <APIKeysView addNotification={addNotification} />;
      default:
        return <HomeView />;
    }
  };

  return (
    <div className="flex h-screen bg-gray-100">
      {/* Sidebar */}
      <Sidebar 
        currentView={currentView} 
        onViewChange={handleViewChange}
      />
      
      {/* Contenido principal */}
      <div className="flex-1 flex flex-col">
        {/* Top Navbar */}
        <TopNavbar 
          onToggleHelp={() => setShowHelp(!showHelp)}
        />
        
        {/* Contenido de la vista + Panel de ayuda */}
        <div className="flex flex-1">
          {renderCurrentView()}
          {showHelp && <HelpPanel onClose={() => setShowHelp(false)} />}
        </div>
      </div>

      {/* Componentes globales */}
      <NotificationContainer notifications={notifications} />

      {/* Modales */}
      <OrderDetailModal
        order={selectedOrder}
        isOpen={!!selectedOrder}
        onClose={() => setSelectedOrder(null)}
        onOrderUpdate={updateOrderInGrid}
        onMarkAsPaid={markAsPaid}
        onPrepareOrder={prepareOrder}
        isLoading={selectedOrder ? isOrderLoading(selectedOrder.orderId) : false}
      />
    </div>
  );
};

export default Admin;