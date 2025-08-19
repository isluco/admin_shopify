// hooks/useNotifications.ts - VERSIÓN ULTRA-ROBUSTA

'use client';

import { useState, useCallback, useRef } from 'react';
import type { NotificationMessage } from '../types/admin.types';

// Función para generar ID único ultra-robusto
const generateUniqueId = (() => {
  let counter = 0;
  
  return (): string => {
    const timestamp = Date.now();
    const randomPart = Math.random().toString(36).substr(2, 9);
    const counterPart = (++counter).toString(36);
    
    // Si crypto está disponible, usar también valores crypto-seguros
    if (typeof window !== 'undefined' && window.crypto && window.crypto.getRandomValues) {
      const array = new Uint32Array(1);
      window.crypto.getRandomValues(array);
      const cryptoPart = array[0].toString(36);
      return `${timestamp}-${counterPart}-${randomPart}-${cryptoPart}`;
    }
    
    return `${timestamp}-${counterPart}-${randomPart}`;
  };
})();

export const useNotifications = () => {
  const [notifications, setNotifications] = useState<NotificationMessage[]>([]);

  const addNotification = useCallback((text: string, type: 'success' | 'error' | 'info' = 'info') => {
    // Generar ID único ultra-robusto
    const id = generateUniqueId();
    
    const newNotification: NotificationMessage = { 
      id, 
      text, 
      type, 
      timestamp: Date.now() 
    };
    
    setNotifications(prev => [...prev, newNotification]);
    
    // Auto-remover después de 5 segundos
    setTimeout(() => {
      setNotifications(prev => prev.filter(n => n.id !== id));
    }, 5000);
  }, []);

  const removeNotification = useCallback((id: string) => {
    setNotifications(prev => prev.filter(n => n.id !== id));
  }, []);

  const clearAllNotifications = useCallback(() => {
    setNotifications([]);
  }, []);

  return {
    notifications,
    addNotification,
    removeNotification,
    clearAllNotifications
  };
};