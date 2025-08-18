// common/NotificationContainer.tsx

'use client';

import React from 'react';
import { CheckCircle, AlertCircle, Info, X } from 'lucide-react';
import type { NotificationMessage } from '../types/admin.types';

interface NotificationContainerProps {
  notifications: NotificationMessage[];
}

const NotificationContainer: React.FC<NotificationContainerProps> = ({ notifications }) => {
  const getIcon = (type: string) => {
    switch (type) {
      case 'success':
        return <CheckCircle size={16} />;
      case 'error':
        return <AlertCircle size={16} />;
      default:
        return <Info size={16} />;
    }
  };

  const getStyles = (type: string) => {
    switch (type) {
      case 'success':
        return 'bg-green-500 border-green-600';
      case 'error':
        return 'bg-red-500 border-red-600';
      default:
        return 'bg-blue-500 border-blue-600';
    }
  };

  if (notifications.length === 0) return null;

  return (
    <div className="fixed top-4 right-4 z-50 space-y-2">
      {notifications.map((notification) => (
        <div
          key={notification.id}
          className={`px-4 py-3 rounded-lg shadow-lg text-white font-medium text-sm animate-in slide-in-from-right-5 flex items-start space-x-2 max-w-sm border-l-4 ${getStyles(notification.type)}`}
        >
          <div className="flex-shrink-0 mt-0.5">
            {getIcon(notification.type)}
          </div>
          <div className="flex-1 min-w-0">
            <p className="break-words">{notification.text}</p>
          </div>
        </div>
      ))}
    </div>
  );
};

export default NotificationContainer;