import React from 'react';
import { useSidebar } from '../context/SidebarContext';

const MainContent = ({ children, className = '' }) => {
  const { collapsed } = useSidebar();
  
  return (
    <div 
      className={`flex-1 transition-all duration-300 ${
        collapsed ? 'ml-24' : 'ml-72'
      } ${className}`}
    >
      {children}
    </div>
  );
};

export default MainContent;
