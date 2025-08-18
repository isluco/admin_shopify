// views/HomeView.tsx

'use client';

import React from 'react';
import { 
  Store, 
  Package, 
  Palette, 
  CreditCard, 
  Truck, 
  Globe,
  TrendingUp,
  Target,
  ShoppingBag,
  ArrowRight,
  Zap,
  Users,
  BarChart3
} from 'lucide-react';

const HomeView: React.FC = () => {
  const quickActions = [
    { 
      icon: Store, 
      title: 'Editar nombre de tienda', 
      description: 'Personaliza tu tienda', 
      color: 'bg-blue-500',
      href: '#'
    },
    { 
      icon: Package, 
      title: 'Agregar más productos', 
      description: 'Expande tu catálogo', 
      color: 'bg-green-500',
      href: '#'
    },
    { 
      icon: Palette, 
      title: 'Personalizar tema', 
      description: 'Diseña tu tienda', 
      color: 'bg-purple-500',
      href: '#'
    },
    { 
      icon: CreditCard, 
      title: 'Configurar pagos', 
      description: 'Métodos de pago', 
      color: 'bg-yellow-500',
      href: '#'
    },
    { 
      icon: Truck, 
      title: 'Tarifas de envío', 
      description: 'Opciones de entrega', 
      color: 'bg-red-500',
      href: '#'
    },
    { 
      icon: Globe, 
      title: 'Tienda en línea', 
      description: 'Apariencia online', 
      color: 'bg-indigo-500',
      href: '#'
    },
  ];

  const discoverMore = [
    {
      icon: TrendingUp,
      title: 'Impulsa el tráfico',
      description: 'Utiliza herramientas de marketing para atraer más clientes potenciales.',
      color: 'text-green-600',
      bgColor: 'bg-green-50'
    },
    {
      icon: Target,
      title: 'Mejora la conversión',
      description: 'Convierte más clientes más rápido con herramientas integradas.',
      color: 'text-blue-600',
      bgColor: 'bg-blue-50'
    },
    {
      icon: ShoppingBag,
      title: 'Aumenta el valor',
      description: 'Incrementa las ventas expandiendo a nuevos canales y ofreciendo paquetes.',
      color: 'text-purple-600',
      bgColor: 'bg-purple-50'
    }
  ];

  const stats = [
    { label: 'Pedidos hoy', value: '12', icon: ShoppingBag, color: 'text-blue-600' },
    { label: 'Ventas totales', value: '$2,450', icon: BarChart3, color: 'text-green-600' },
    { label: 'Clientes activos', value: '48', icon: Users, color: 'text-purple-600' },
  ];

  return (
    <div className="flex-1 bg-gray-50 p-6 overflow-y-auto">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">¡Te damos la bienvenida a T1!</h1>
        <p className="text-gray-600">¿Tienes preguntas? Contacta al soporte: 123 1222 1223</p>
      </div>

      {/* Estadísticas rápidas */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
        {stats.map((stat, index) => {
          const Icon = stat.icon;
          return (
            <div key={index} className="bg-white p-4 rounded-lg shadow-sm border border-gray-200">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">{stat.label}</p>
                  <p className="text-2xl font-bold text-gray-900">{stat.value}</p>
                </div>
                <div className={`p-2 rounded-lg bg-gray-50 ${stat.color}`}>
                  <Icon size={24} />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Panel de accesos rápidos */}
      <div className="mb-8">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-semibold text-gray-900">Accesos rápidos</h2>
          <span className="text-sm text-gray-500">Configura tu tienda</span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {quickActions.map((action, index) => {
            const Icon = action.icon;
            return (
              <div
                key={index}
                className="bg-white p-6 rounded-lg shadow-sm hover:shadow-md transition-all duration-200 cursor-pointer group border border-gray-200 hover:border-gray-300"
                onClick={() => console.log(`Navegando a: ${action.title}`)}
              >
                <div className="flex items-start space-x-3">
                  <div className={`p-2 rounded-lg ${action.color} text-white group-hover:scale-110 transition-transform duration-200`}>
                    <Icon size={20} />
                  </div>
                  <div className="flex-1">
                    <h3 className="font-medium text-gray-900 mb-1 group-hover:text-blue-600 transition-colors">
                      {action.title}
                    </h3>
                    <p className="text-sm text-gray-600">{action.description}</p>
                  </div>
                  <ArrowRight size={16} className="text-gray-400 group-hover:text-blue-600 transition-colors opacity-0 group-hover:opacity-100" />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Panel Descubre más */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <div className="text-center mb-6">
          <div className="flex items-center justify-center mb-2">
            <Zap className="text-yellow-500 mr-2" size={24} />
            <h2 className="text-xl font-semibold text-gray-900">Descubre más de nosotros</h2>
          </div>
          <p className="text-gray-600">Explora funciones y canales de ventas para hacer crecer tu negocio</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
          {discoverMore.map((item, index) => {
            const Icon = item.icon;
            return (
              <div key={index} className="text-center group cursor-pointer">
                <div className={`inline-flex p-4 rounded-full ${item.bgColor} mb-3 group-hover:scale-110 transition-transform duration-200`}>
                  <Icon size={24} className={item.color} />
                </div>
                <h3 className="font-medium text-gray-900 mb-2 group-hover:text-blue-600 transition-colors">
                  {item.title}
                </h3>
                <p className="text-sm text-gray-600">{item.description}</p>
              </div>
            );
          })}
        </div>

        <div className="text-center">
          <button className="bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 transition-colors inline-flex items-center space-x-2 group">
            <span>Explorar ahora</span>
            <ArrowRight size={16} className="group-hover:translate-x-1 transition-transform" />
          </button>
        </div>
      </div>

      {/* Footer info */}
      <div className="mt-8 text-center text-sm text-gray-500">
        <p>¿Necesitas ayuda? Haz clic en el ícono de usuario en la barra superior para acceder al centro de ayuda.</p>
      </div>
    </div>
  );
};

export default HomeView;