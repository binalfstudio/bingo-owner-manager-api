import { ReactNode } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';

interface LayoutProps {
  children: ReactNode;
  onLogout: () => void;
}

const navItems = [
  { path: '/dashboard',  label: 'Dashboard',  icon: '📊' },
  { path: '/customers',  label: 'Customers',  icon: '👥' },
  { path: '/packages',   label: 'Packages',   icon: '📦' },
  { path: '/licenses',   label: 'Licenses',   icon: '🔑' },
  { path: '/recharge',   label: 'Recharge',   icon: '⚡' },
  { path: '/payments',   label: 'Payments',   icon: '💳' },
  { path: '/reports',    label: 'Reports',    icon: '📈' },
  { path: '/settings',   label: 'Settings',   icon: '⚙️'  },
];

export default function Layout({ children, onLogout }: LayoutProps) {
  const navigate = useNavigate();
  const { pathname } = useLocation();

  return (
    <div className="flex h-screen bg-gray-100 overflow-hidden">
      {/* Sidebar */}
      <aside className="w-56 bg-gray-900 flex flex-col flex-shrink-0">
        {/* Logo */}
        <div className="px-5 py-5 border-b border-gray-700">
          <div className="text-white font-bold text-base leading-tight">Bingo Owner</div>
          <div className="text-gray-400 text-xs mt-0.5">Manager v1.0</div>
        </div>

        {/* Nav */}
        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const active = pathname === item.path;
            return (
              <button
                key={item.path}
                onClick={() => navigate(item.path)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  active
                    ? 'bg-blue-600 text-white'
                    : 'text-gray-300 hover:bg-gray-800 hover:text-white'
                }`}
              >
                <span className="text-base">{item.icon}</span>
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Logout */}
        <div className="px-3 py-4 border-t border-gray-700">
          <button
            onClick={onLogout}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-gray-300 hover:bg-red-700 hover:text-white transition-colors"
          >
            <span className="text-base">🚪</span>
            Logout
          </button>
        </div>
      </aside>

      {/* Page content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {children}
      </div>
    </div>
  );
}
