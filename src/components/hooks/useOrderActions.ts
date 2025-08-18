// hooks/useOrderActions.ts

'use client';

import { useState, useCallback } from 'react';
import type { Order } from '../types/admin.types';

// Importar los servicios API (ajusta la ruta según tu proyecto)
import { 
  apiMarkOrderPaid,
  apiPrepareOrder,
} from '@/lib/api';

export const useOrderActions = (addNotification: (text: string, type: 'success' | 'error' | 'info') => void) => {
  const [orderLoadingStates, setOrderLoadingStates] = useState<Record<string, boolean>>({});

  // Función para manejar estados de carga por pedido
  const setOrderLoading = useCallback((orderId: string, loading: boolean) => {
    setOrderLoadingStates(prev => ({
      ...prev,
      [orderId]: loading
    }));
  }, []);

  // Verificar si un pedido está cargando
  const isOrderLoading = useCallback((orderId: string): boolean => {
    return orderLoadingStates[orderId] || false;
  }, [orderLoadingStates]);

  // Actualizar pedido en el grid
  const updateOrderInGrid = useCallback((updatedOrder: Order) => {
    // Esta función se puede expandir según cómo manejes el estado de los pedidos
    console.log('Actualizando pedido en grid:', updatedOrder);
    addNotification('Pedido actualizado exitosamente', 'success');
  }, [addNotification]);

  // Marcar pedido como pagado
  const markAsPaid = useCallback(async (orderId: string) => {
    setOrderLoading(orderId, true);
    
    try {
      console.log('🔄 Marcando pedido como pagado:', orderId);
      
      const paymentData = {
        payment_method: "stripe",
        payment_amount: "0", // Se calculará en el backend
        payment_reference: `ref_${Date.now()}`,
        staff_name: "Admin User",
        payment_notes: "Pago procesado desde admin"
      };

      const response = await apiMarkOrderPaid(orderId, paymentData);
      
      console.log('✅ Respuesta de marcar como pagado:', response);

      if (response.success) {
        if (response.order) {
          updateOrderInGrid(response.order);
        }
        addNotification(response.message || 'Pedido marcado como pagado exitosamente', 'success');
        console.log('🎉 Pedido actualizado en el grid');
      } else {
        throw new Error(response.message || 'Error desconocido');
      }

    } catch (error: any) {
      console.error('⚠ Error marcando pedido como pagado:', error);
      addNotification(
        `Error al marcar como pagado: ${error.message || 'Error desconocido'}`, 
        'error'
      );
    } finally {
      setOrderLoading(orderId, false);
    }
  }, [setOrderLoading, updateOrderInGrid, addNotification]);

  // Preparar pedido
  const prepareOrder = useCallback(async (orderId: string) => {
    setOrderLoading(orderId, true);
    
    try {
      console.log('🔄 Preparando pedido:', orderId);
      
      const response = await apiPrepareOrder(orderId, {
        staff_name: "Admin User",
        preparation_notes: "Pedido preparado desde admin"
      });
      
      console.log('✅ Respuesta de preparar pedido:', response);

      if (response.success) {
        if (response.order) {
          updateOrderInGrid(response.order);
        }
        addNotification(response.message || 'Pedido marcado como preparado exitosamente', 'success');
        console.log('🎉 Pedido actualizado en el grid');
      } else {
        throw new Error(response.message || 'Error desconocido');
      }

    } catch (error: any) {
      console.error('⚠ Error preparando pedido:', error);
      addNotification(
        `Error al preparar pedido: ${error.message || 'Error desconocido'}`, 
        'error'
      );
    } finally {
      setOrderLoading(orderId, false);
    }
  }, [setOrderLoading, updateOrderInGrid, addNotification]);

  return {
    orderLoadingStates,
    updateOrderInGrid,
    markAsPaid,
    prepareOrder,
    isOrderLoading,
    setOrderLoading
  };
};