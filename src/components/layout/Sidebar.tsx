// layout/Sidebar.tsx

'use client';

import React, { useState } from 'react';
import { 
  Home, 
  ShoppingCart, 
  Shield, 
  Package, 
  Users, 
  BarChart3, 
  Settings,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';
import type { ViewType } from '../types/admin.types';

interface SidebarProps {
  currentView: ViewType;
  onViewChange: (view: ViewType) => void;
}

const Sidebar: React.FC<SidebarProps> = ({ currentView, onViewChange }) => {
  const [collapsed, setCollapsed] = useState(false);

  const menuItems = [
    { key: 'home', label: 'Inicio', icon: Home },
    { key: 'orders', label: 'Pedidos', icon: ShoppingCart },
    { key: 'api-keys', label: 'API Keys', icon: Shield },
    { key: 'products', label: 'Productos', icon: Package, disabled: true },
    { key: 'customers', label: 'Clientes', icon: Users, disabled: true },
    { key: 'analytics', label: 'Analíticas', icon: BarChart3, disabled: true },
  ];

  return (
    <div className={`bg-gray-800 transition-all duration-300 ${collapsed ? 'w-12' : 'w-56'} min-h-screen relative`}>
      {/* Header */}
      <div className="p-3 bg-gray-200 ">
        <div className="flex items-center space-x-2">
          <div className="w-8 h-8 bg-red-600 rounded-md flex items-center justify-center">
            <span className="text-white font-bold text-xs">T1</span>
          </div>
          {!collapsed && <span className="font-semibold text-white text-md">T1 Admin</span>}
        </div>
      </div>
      
      {/* Toggle button */}
      <button
        onClick={() => setCollapsed(!collapsed)}
        className="absolute -right-3 top-20 bg-white border border-gray-200 rounded-full p-1 shadow-md hover:shadow-lg transition-shadow z-10"
      >
        {collapsed ? <ChevronRight size={14} /> : <ChevronLeft size={14} />}
      </button>
      
      {/* Navigation */}
      <nav className="pt-4 px-2 navbar-left-b">
        <div className="space-y-1">
          {menuItems.map((item) => {
            const Icon = item.icon;
            const isActive = currentView === item.key;
            const isDisabled = item.disabled;
            
            return (
              <button
                key={item.key}
                onClick={() => !isDisabled && onViewChange(item.key as ViewType)}
                disabled={isDisabled}
                className={`flex items-center space-x-2 w-full p-1.5 rounded-md text-xs font-semibold transition-colors ${
                  isActive 
                    ? 'item-navbar-selected text-white' 
                    : isDisabled
                    ? 'text-gray-400 cursor-not-allowed'
                    : 'text-gray-700 hover:bg-gray-800 hover:text-white'
                }`}
                title={collapsed ? item.label : undefined}
              >
                <Icon size={16} />
                {!collapsed && <span>{item.label}</span>}
              </button>
            );
          })}
        </div>
        
        {/* Configuración al final */}
        <div className="absolute bottom-1 left-2 right-2">
          <button 
            className="flex items-center space-x-2 w-full p-1.5 rounded-md text-xs text-gray-700 hover:bg-gray-800 hover:text-white transition-colors"
            title={collapsed ? 'Configuración' : undefined}
          >
            <Settings size={16} />
            {!collapsed && <span>Configuración</span>}
          </button>
        </div>
      </nav>
    </div>
  );
};

export default Sidebar;