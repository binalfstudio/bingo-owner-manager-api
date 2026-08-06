import { useState, useEffect } from 'react';
import Layout from '../../components/Layout';

interface DashboardProps { onLogout: () => void; }

interface DashboardStats {
  totalCustomers: number;
  activeLicenses: number;
  expiredLicenses: number;
  packagesSold: number;
  totalRevenue: number;
  totalRechargeCodes: number;
  usedRechargeCodes: number;
  unusedRechargeCodes: number;
}

const statCards = (s: DashboardStats) => [
  { label: 'Total Operators',      value: s.totalCustomers,                           color: 'text-blue-600',   bg: 'bg-blue-50',   icon: '👥' },
  { label: 'Active Licenses',      value: s.activeLicenses,                           color: 'text-green-600',  bg: 'bg-green-50',  icon: '🔑' },
  { label: 'Expired Licenses',     value: s.expiredLicenses,                          color: 'text-red-500',    bg: 'bg-red-50',    icon: '⛔' },
  { label: 'Packages Sold',        value: s.packagesSold,                             color: 'text-purple-600', bg: 'bg-purple-50', icon: '📦' },
  { label: 'Total Revenue (Birr)', value: s.totalRevenue.toLocaleString(),            color: 'text-emerald-600',bg: 'bg-emerald-50',icon: '💰' },
  { label: 'Recharge Codes Total', value: s.totalRechargeCodes,                       color: 'text-orange-500', bg: 'bg-orange-50', icon: '⚡' },
  { label: 'Codes Used',           value: s.usedRechargeCodes,                        color: 'text-gray-600',   bg: 'bg-gray-50',   icon: '✅' },
  { label: 'Codes Unused',         value: s.unusedRechargeCodes,                      color: 'text-teal-600',   bg: 'bg-teal-50',   icon: '🔄' },
];

export default function Dashboard({ onLogout }: DashboardProps) {
  const [stats, setStats]   = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => { fetchStats(); }, []);

  const fetchStats = async () => {
    try {
      const result = await window.electronAPI.getDashboardStats();
      if (result.success) setStats(result.stats);
    } catch (e) { console.error('Failed to fetch stats:', e); }
    finally { setLoading(false); }
  };

  return (
    <Layout onLogout={onLogout}>
      {/* Header */}
      <header className="bg-white border-b border-gray-200 px-8 py-5 flex items-center justify-between flex-shrink-0">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
          <p className="text-sm text-gray-500 mt-0.5">Business overview</p>
        </div>
        <button onClick={fetchStats}
          className="text-sm text-blue-600 hover:text-blue-800 font-medium transition">
          ↻ Refresh
        </button>
      </header>

      <main className="flex-1 overflow-y-auto px-8 py-6">
        {loading ? (
          <div className="flex items-center justify-center h-64 text-gray-400 text-sm">
            Loading dashboard...
          </div>
        ) : stats ? (
          <>
            {/* Stats grid */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-5 mb-8">
              {statCards(stats).map(card => (
                <div key={card.label} className={`rounded-xl border border-gray-100 shadow-sm p-5 ${card.bg}`}>
                  <div className="flex items-start justify-between mb-3">
                    <span className="text-2xl">{card.icon}</span>
                  </div>
                  <div className={`text-3xl font-bold ${card.color}`}>{card.value}</div>
                  <div className="text-sm text-gray-500 mt-1">{card.label}</div>
                </div>
              ))}
            </div>

            {/* Quick links */}
            <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6">
              <h2 className="text-base font-semibold text-gray-900 mb-1">Quick Summary</h2>
              <p className="text-sm text-gray-500 mb-4">Use the sidebar to navigate between modules.</p>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {[
                  { label: 'Manage Customers', path: '/customers', icon: '👥' },
                  { label: 'Manage Packages',  path: '/packages',  icon: '📦' },
                  { label: 'Manage Licenses',  path: '/licenses',  icon: '🔑' },
                  { label: 'Recharge Codes',   path: '/recharge',  icon: '⚡' },
                ].map(link => (
                  <a key={link.path} href={link.path}
                    className="flex items-center gap-2 px-4 py-3 rounded-lg bg-gray-50 hover:bg-blue-50 hover:text-blue-700 text-gray-700 text-sm font-medium transition-colors border border-gray-100">
                    <span>{link.icon}</span>{link.label}
                  </a>
                ))}
              </div>
            </div>
          </>
        ) : (
          <div className="text-center text-gray-400 text-sm py-16">Failed to load dashboard data.</div>
        )}
      </main>
    </Layout>
  );
}
