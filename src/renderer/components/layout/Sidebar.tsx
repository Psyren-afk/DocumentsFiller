import React from 'react';
import { NavLink } from 'react-router-dom';

const navItems = [
  { to: '/', label: 'Dashboard', icon: '📋' },
  { to: '/admin/templates', label: 'Templates & Mapping', icon: '⚙️' },
  { to: '/admin/custom-fields', label: 'Custom Fields', icon: '📝' },
];

export function Sidebar() {
  return (
    <aside className="w-60 bg-white border-r border-gray-200 flex flex-col h-full">
      <div className="px-5 py-4 border-b border-gray-200">
        <h1 className="text-lg font-bold text-primary-700">DocumentsFiller</h1>
        <p className="text-xs text-gray-400 mt-0.5">Forms Assistant</p>
      </div>
      <nav className="flex-1 px-3 py-4 space-y-1">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === '/'}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-primary-50 text-primary-700'
                  : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
              }`
            }
          >
            <span>{item.icon}</span>
            {item.label}
          </NavLink>
        ))}
      </nav>
      <div className="px-5 py-3 border-t border-gray-200 text-xs text-gray-400">
        v1.0.0
      </div>
    </aside>
  );
}
