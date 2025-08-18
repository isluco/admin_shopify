// layout/HelpPanel.tsx

'use client';

import React, { useState } from 'react';
import { X, HelpCircle, MessageCircle, ExternalLink } from 'lucide-react';

interface HelpPanelProps {
  onClose: () => void;
}

const HelpPanel: React.FC<HelpPanelProps> = ({ onClose }) => {
  const [question, setQuestion] = useState('');

  const handleSubmitQuestion = () => {
    if (question.trim()) {
      // Aquí iría la lógica para enviar la pregunta
      console.log('Pregunta enviada:', question);
      setQuestion('');
      // Aquí podrías mostrar una notificación de éxito
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && e.ctrlKey) {
      handleSubmitQuestion();
    }
  };

  return (
    <div className="w-80 bg-white border-l border-gray-200 flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-gray-200">
        <div className="flex items-center space-x-2">
          <HelpCircle size={18} className="text-blue-500" />
          <h3 className="font-semibold text-sm">Centro de Ayuda</h3>
        </div>
        <button 
          onClick={onClose}
          className="text-gray-400 hover:text-gray-600 transition-colors"
        >
          <X size={16} />
        </button>
      </div>
      
      {/* Contenido */}
      <div className="flex-1 p-4 space-y-4 overflow-y-auto">
        {/* Tareas pendientes */}
        <div className="bg-blue-50 p-3 rounded-md border border-blue-200">
          <h4 className="font-medium mb-2 text-xs text-blue-800">Configuración pendiente</h4>
          <ul className="space-y-1 text-xs text-blue-700">
            <li className="flex items-center space-x-1">
              <span>•</span>
              <span>Completar configuración de la cuenta</span>
            </li>
            <li className="flex items-center space-x-1">
              <span>•</span>
              <span>Configurar métodos de pago</span>
            </li>
            <li className="flex items-center space-x-1">
              <span>•</span>
              <span>Revisar configuración de envíos</span>
            </li>
          </ul>
        </div>

        {/* Accesos rápidos */}
        <div>
          <h4 className="font-medium mb-2 text-xs text-gray-700">Accesos rápidos</h4>
          <div className="space-y-1">
            <button className="w-full text-left p-2 text-xs text-gray-600 hover:bg-gray-50 rounded flex items-center justify-between group">
              <span>📖 Documentación</span>
              <ExternalLink size={12} className="opacity-0 group-hover:opacity-100 transition-opacity" />
            </button>
            <button className="w-full text-left p-2 text-xs text-gray-600 hover:bg-gray-50 rounded flex items-center justify-between group">
              <span>🎥 Tutoriales en video</span>
              <ExternalLink size={12} className="opacity-0 group-hover:opacity-100 transition-opacity" />
            </button>
            <button className="w-full text-left p-2 text-xs text-gray-600 hover:bg-gray-50 rounded flex items-center justify-between group">
              <span>💬 Contactar soporte</span>
              <ExternalLink size={12} className="opacity-0 group-hover:opacity-100 transition-opacity" />
            </button>
            <button className="w-full text-left p-2 text-xs text-gray-600 hover:bg-gray-50 rounded flex items-center justify-between group">
              <span>🚀 Novedades</span>
              <ExternalLink size={12} className="opacity-0 group-hover:opacity-100 transition-opacity" />
            </button>
          </div>
        </div>

        {/* Tips rápidos */}
        <div className="bg-yellow-50 p-3 rounded-md border border-yellow-200">
          <h4 className="font-medium mb-2 text-xs text-yellow-800">💡 Tip del día</h4>
          <p className="text-xs text-yellow-700">
            Usa <kbd className="px-1 py-0.5 bg-yellow-200 rounded text-xs">Ctrl + K</kbd> para buscar rápidamente en el admin.
          </p>
        </div>
      </div>
      
      {/* Chat de ayuda */}
      <div className="border-t border-gray-200 p-4">
        <h4 className="font-medium mb-3 text-xs flex items-center">
          <MessageCircle size={14} className="mr-1" />
          ¿En qué te puedo ayudar?
        </h4>
        <div className="space-y-2">
          <textarea
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            onKeyDown={handleKeyPress}
            placeholder="Describe tu pregunta o problema..."
            className="w-full border border-gray-300 rounded-md px-2 py-1.5 text-xs resize-none h-16 focus:outline-none focus:border-blue-500"
            rows={3}
          />
          <div className="flex items-center justify-between">
            <span className="text-xs text-gray-500">Ctrl + Enter para enviar</span>
            <button
              onClick={handleSubmitQuestion}
              disabled={!question.trim()}
              className="bg-blue-600 text-white py-1.5 px-3 rounded-md text-xs hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              Enviar
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default HelpPanel;