// layout/TopNavbar.tsx

'use client';

import React, { useState } from 'react';
import { Search, Bell, User, Store } from 'lucide-react';

interface TopNavbarProps {
  onToggleHelp: () => void;
}

const TopNavbar: React.FC<TopNavbarProps> = ({ onToggleHelp }) => {
  const [searchTerm, setSearchTerm] = useState('');

  return (
    <div className="bg-black border-gray-700 flex items-center justify-between p-3 ">
      {/* Lado izquierdo */}
      <div className="flex items-center space-x-4 navbar-top-custom-height">
        
        
        <div className="relative  ml-53 ">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={16} />
          <input 
            type="text" 
            placeholder="Buscar"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10 pr-4 py-1 bg-gray-700 text-white rounded-xl border border-gray-600 focus:outline-none focus:border-blue-500 text-sm w-160 element-search"
          />
        </div>
      </div>
      
      {/* Lado derecho */}
      <div className="flex items-center space-x-3">
        <button className="text-gray-300 hover:text-white transition-colors">
          <Bell size={18} />
        </button>
        <button 
          onClick={onToggleHelp}
          className="text-gray-300 hover:text-white transition-colors"
        >
          <User size={18} />
        </button>
        <div className="flex items-center space-x-2 text-gray-300">
          <Store size={16} />
          <span className="text-sm">T1 Store</span>
        </div>
      </div>
    </div>
  );
};

export default TopNavbar;