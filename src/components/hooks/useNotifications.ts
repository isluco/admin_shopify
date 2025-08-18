// hooks/useNotifications.ts

'use client';

import { useState, useCallback } from 'react';
import type { NotificationMessage } from '../types/admin.types';

export const useNotifications = () => {
  const [notifications, setNotifications] = useState<NotificationMessage[]>([]);

  const addNotification = useCallback((text: string, type: 'success' | 'error' | 'info' = 'info') => {
    const id = Date.now().toString();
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