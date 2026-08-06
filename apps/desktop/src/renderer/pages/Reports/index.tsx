import { useState, useEffect } from 'react';
import Layout from '../../components/Layout';

interface ReportsProps { onLogout: () => void; }
type TabId = 'customers' | 'packages' | 'payments' | 'recharge' | 'licenses';

const TABS: { id: TabId; label: string; icon: string }[] = [
  { id: 'customers', label: 'Customers',    icon: '👥' },
  { id: 'packages',  label: 'Packages',     icon: '📦' },
  { id: 'payments',  label: 'Payments',     icon: '💳' },
  { id: 'recharge',  label: 'Recharge',     icon: '⚡' },
  { id: 'licenses',  label: 'Licenses',     icon: '🔑' },
];

function StatCard({ label, value, color = 'text-blue-600' }: { label: string; value: string | number; color?: string }) {
  return (
    <div className="bg-white rounded-lg border border-gray-100 shadow-sm p-4">
      <div className={`text-2xl font-bold ${color}`}>{typeof value === 'number' ? value.toLocaleString() : value}</div>
      <div className="text-xs text-gray-500 mt-1">{label}</div>
    </div>
  );
}

export default function Reports({ onLogout }: ReportsProps) {
  const [reports, setReports] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setTab]   = useState<TabId>('customers');

  useEffect(() => { fetchReports(); }, []);

  const fetchReports = async () => {
    setLoading(true);
    try {
      const result = await window.electronAPI.getReports();
      if (result.success) setReports(result.reports);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  return (
    <Layout onLogout={onLogout}>
      <header className="bg-white border-b border-gray-200 px-8 py-5 flex items-center justify-between flex-shrink-0">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Reports</h1>
          <p className="text-sm text-gray-500 mt-0.5">Business analytics and summaries</p>
        </div>
        <button onClick={fetchReports} className="text-sm text-blue-600 hover:text-blue-800 font-medium transition">
          ↻ Refresh
        </button>
      </header>

      {/* Tabs */}
      <div className="bg-white border-b border-gray-200 px-8 flex-shrink-0">
        <div className="flex gap-1">
          {TABS.map(t => (
            <button key={t.id} onClick={() => setTab(t.id)}
              className={`flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 transition-colors ${
                activeTab === t.id
                  ? 'border-blue-600 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}>
              <span>{t.icon}</span>{t.label}
            </button>
          ))}
        </div>
      </div>

      <main className="flex-1 overflow-y-auto px-8 py-6">
        {loading ? (
          <div className="flex items-center justify-center h-64 text-gray-400 text-sm">Generating reports...</div>
        ) : !reports ? (
          <div className="flex items-center justify-center h-64 text-gray-400 text-sm">Failed to load reports.</div>
        ) : (
          <>
            {/* ── CUSTOMERS ── */}
            {activeTab === 'customers' && (
              <div className="space-y-6">
                <div className="grid grid-cols-3 gap-5">
                  <StatCard label="Total Customers"    value={reports.customers.total}    color="text-blue-600" />
                  <StatCard label="Active Customers"   value={reports.customers.active}   color="text-green-600" />
                  <StatCard label="Inactive Customers" value={reports.customers.inactive} color="text-red-500" />
                </div>
                <div className="bg-white rounded-lg border border-gray-100 shadow-sm overflow-hidden">
                  <div className="px-6 py-4 border-b border-gray-100 font-semibold text-gray-800 text-sm">All Customers</div>
                  <table className="min-w-full divide-y divide-gray-100">
                    <thead className="bg-gray-50">
                      <tr>{['Hall Name','Owner','Phone','Location','Status','Licenses','Payments','Recharge Codes'].map(h =>
                        <th key={h} className="px-5 py-3 text-left text-xs font-semibold text-gray-500 uppercase">{h}</th>
                      )}</tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {reports.customers.rows.map((c: any) => (
                        <tr key={c.id} className="hover:bg-gray-50">
                          <td className="px-5 py-3 text-sm font-medium text-gray-900">{c.hallName}</td>
                          <td className="px-5 py-3 text-sm text-gray-600">{c.ownerName}</td>
                          <td className="px-5 py-3 text-sm text-gray-500">{c.phone}</td>
                          <td className="px-5 py-3 text-sm text-gray-500">{c.location}</td>
                          <td className="px-5 py-3">
                            <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${c.status === 'active' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-700'}`}>{c.status}</span>
                          </td>
                          <td className="px-5 py-3 text-sm text-gray-500">{c._count.licenses}</td>
                          <td className="px-5 py-3 text-sm text-gray-500">{c._count.payments}</td>
                          <td className="px-5 py-3 text-sm text-gray-500">{c._count.rechargeCodes}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* ── PACKAGES ── */}
            {activeTab === 'packages' && (
              <div className="space-y-6">
                <div className="grid grid-cols-2 gap-5">
                  <StatCard label="Total Packages"  value={reports.packages.total} color="text-purple-600" />
                  <StatCard label="Total Revenue (Birr)" value={reports.payments.totalRevenue} color="text-emerald-600" />
                </div>
                <div className="bg-white rounded-lg border border-gray-100 shadow-sm overflow-hidden">
                  <div className="px-6 py-4 border-b border-gray-100 font-semibold text-gray-800 text-sm">Package Performance</div>
                  <table className="min-w-full divide-y divide-gray-100">
                    <thead className="bg-gray-50">
                      <tr>{['Package','Price (Birr)','Points','Payments','Recharge Codes','Revenue (Birr)'].map(h =>
                        <th key={h} className="px-5 py-3 text-left text-xs font-semibold text-gray-500 uppercase">{h}</th>
                      )}</tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {reports.packages.rows.map((p: any) => (
                        <tr key={p.id} className="hover:bg-gray-50">
                          <td className="px-5 py-3 text-sm font-semibold text-gray-900">{p.name}</td>
                          <td className="px-5 py-3 text-sm text-gray-700">{p.price.toLocaleString()}</td>
                          <td className="px-5 py-3 text-sm text-gray-700">{p.points.toLocaleString()}</td>
                          <td className="px-5 py-3 text-sm text-gray-500">{p._count.payments}</td>
                          <td className="px-5 py-3 text-sm text-gray-500">{p._count.rechargeCodes}</td>
                          <td className="px-5 py-3 text-sm font-semibold text-emerald-700">{p.totalRevenue.toLocaleString()}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* ── PAYMENTS ── */}
            {activeTab === 'payments' && (
              <div className="space-y-6">
                <div className="grid grid-cols-3 gap-5">
                  <StatCard label="Total Payments"      value={reports.payments.total}        color="text-blue-600" />
                  <StatCard label="Total Revenue (Birr)" value={reports.payments.totalRevenue} color="text-emerald-600" />
                  <StatCard label="Avg. Payment (Birr)"
                    value={reports.payments.total > 0 ? Math.round(reports.payments.totalRevenue / reports.payments.total) : 0}
                    color="text-purple-600" />
                </div>

                {/* Revenue by method */}
                <div className="bg-white rounded-lg border border-gray-100 shadow-sm p-6">
                  <h3 className="text-sm font-semibold text-gray-800 mb-4">Revenue by Payment Method</h3>
                  <div className="space-y-3">
                    {Object.entries(reports.payments.revenueByMethod as Record<string, number>).map(([method, amount]) => {
                      const pct = reports.payments.totalRevenue > 0 ? Math.round((amount / reports.payments.totalRevenue) * 100) : 0;
                      return (
                        <div key={method}>
                          <div className="flex justify-between text-sm mb-1">
                            <span className="text-gray-700 font-medium">{method}</span>
                            <span className="text-gray-500">{amount.toLocaleString()} Birr ({pct}%)</span>
                          </div>
                          <div className="w-full bg-gray-100 rounded-full h-2">
                            <div className="bg-blue-500 h-2 rounded-full transition-all" style={{ width: `${pct}%` }} />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Monthly revenue */}
                {reports.payments.monthlyRows.length > 0 && (
                  <div className="bg-white rounded-lg border border-gray-100 shadow-sm p-6">
                    <h3 className="text-sm font-semibold text-gray-800 mb-4">Monthly Revenue (Last 12 Months)</h3>
                    <div className="space-y-2">
                      {reports.payments.monthlyRows.map(([month, amount]: [string, number]) => {
                        const max = Math.max(...reports.payments.monthlyRows.map(([,a]: [string,number]) => a));
                        const pct = max > 0 ? Math.round((amount / max) * 100) : 0;
                        return (
                          <div key={month} className="flex items-center gap-3">
                            <span className="text-xs text-gray-500 w-16 flex-shrink-0">{month}</span>
                            <div className="flex-1 bg-gray-100 rounded-full h-2">
                              <div className="bg-emerald-500 h-2 rounded-full" style={{ width: `${pct}%` }} />
                            </div>
                            <span className="text-xs text-gray-700 font-medium w-24 text-right">{amount.toLocaleString()} Birr</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Payment history table */}
                <div className="bg-white rounded-lg border border-gray-100 shadow-sm overflow-hidden">
                  <div className="px-6 py-4 border-b border-gray-100 font-semibold text-gray-800 text-sm">Payment History</div>
                  <table className="min-w-full divide-y divide-gray-100">
                    <thead className="bg-gray-50">
                      <tr>{['Date','Customer','Package','Amount (Birr)','Method'].map(h =>
                        <th key={h} className="px-5 py-3 text-left text-xs font-semibold text-gray-500 uppercase">{h}</th>
                      )}</tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {reports.payments.rows.map((p: any) => (
                        <tr key={p.id} className="hover:bg-gray-50">
                          <td className="px-5 py-3 text-xs text-gray-400">{new Date(p.date).toLocaleDateString()}</td>
                          <td className="px-5 py-3 text-sm text-gray-900">{p.customer.hallName}</td>
                          <td className="px-5 py-3 text-sm text-gray-600">{p.package.name}</td>
                          <td className="px-5 py-3 text-sm font-semibold text-emerald-700">{p.amount.toLocaleString()}</td>
                          <td className="px-5 py-3 text-sm text-gray-500">{p.paymentMethod}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* ── RECHARGE ── */}
            {activeTab === 'recharge' && (
              <div className="space-y-6">
                <div className="grid grid-cols-4 gap-5">
                  <StatCard label="Total Codes"   value={reports.rechargeCodes.total}       color="text-blue-600" />
                  <StatCard label="Unused Codes"  value={reports.rechargeCodes.unused}      color="text-teal-600" />
                  <StatCard label="Used Codes"    value={reports.rechargeCodes.used}        color="text-gray-500" />
                  <StatCard label="Points Issued" value={reports.rechargeCodes.totalPoints} color="text-purple-600" />
                </div>
                <div className="bg-white rounded-lg border border-gray-100 shadow-sm overflow-hidden">
                  <div className="px-6 py-4 border-b border-gray-100 font-semibold text-gray-800 text-sm">All Recharge Codes</div>
                  <table className="min-w-full divide-y divide-gray-100">
                    <thead className="bg-gray-50">
                      <tr>{['Code','Customer','Package','Points','Status','Created','Used At'].map(h =>
                        <th key={h} className="px-5 py-3 text-left text-xs font-semibold text-gray-500 uppercase">{h}</th>
                      )}</tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {reports.rechargeCodes.rows.map((c: any) => (
                        <tr key={c.id} className={`hover:bg-gray-50 ${c.status === 'used' ? 'opacity-60' : ''}`}>
                          <td className="px-5 py-3 font-mono text-sm font-bold text-gray-800">{c.code}</td>
                          <td className="px-5 py-3 text-sm text-gray-700">{c.customer.hallName}</td>
                          <td className="px-5 py-3 text-sm text-gray-600">{c.package.name}</td>
                          <td className="px-5 py-3 text-sm font-medium text-teal-700">{c.points.toLocaleString()}</td>
                          <td className="px-5 py-3">
                            <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${c.status === 'unused' ? 'bg-teal-100 text-teal-800' : 'bg-gray-100 text-gray-600'}`}>{c.status}</span>
                          </td>
                          <td className="px-5 py-3 text-xs text-gray-400">{new Date(c.createdAt).toLocaleDateString()}</td>
                          <td className="px-5 py-3 text-xs text-gray-400">{c.usedAt ? new Date(c.usedAt).toLocaleDateString() : '—'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* ── LICENSES ── */}
            {activeTab === 'licenses' && (
              <div className="space-y-6">
                <div className="grid grid-cols-4 gap-5">
                  <StatCard label="Total Licenses"    value={reports.licenses.total}    color="text-blue-600" />
                  <StatCard label="Active Licenses"   value={reports.licenses.active}   color="text-green-600" />
                  <StatCard label="Expired Licenses"  value={reports.licenses.expired}  color="text-red-500" />
                  <StatCard label="Disabled Licenses" value={reports.licenses.disabled} color="text-gray-500" />
                </div>
                <div className="bg-white rounded-lg border border-gray-100 shadow-sm overflow-hidden">
                  <div className="px-6 py-4 border-b border-gray-100 font-semibold text-gray-800 text-sm">All Licenses</div>
                  <table className="min-w-full divide-y divide-gray-100">
                    <thead className="bg-gray-50">
                      <tr>{['License Key','Customer','Status','Activation','Expiry'].map(h =>
                        <th key={h} className="px-5 py-3 text-left text-xs font-semibold text-gray-500 uppercase">{h}</th>
                      )}</tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {reports.licenses.rows.map((l: any) => (
                        <tr key={l.id} className="hover:bg-gray-50">
                          <td className="px-5 py-3 font-mono text-sm font-bold text-gray-800">{l.licenseKey}</td>
                          <td className="px-5 py-3 text-sm text-gray-700">{l.customer.hallName}</td>
                          <td className="px-5 py-3">
                            <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
                              l.status === 'active' ? 'bg-green-100 text-green-800' :
                              l.status === 'expired' ? 'bg-red-100 text-red-700' : 'bg-gray-100 text-gray-600'
                            }`}>{l.status}</span>
                          </td>
                          <td className="px-5 py-3 text-xs text-gray-400">{l.activationDate ? new Date(l.activationDate).toLocaleDateString() : '—'}</td>
                          <td className="px-5 py-3 text-xs text-gray-400">{l.expiryDate ? new Date(l.expiryDate).toLocaleDateString() : 'No expiry'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </>
        )}
      </main>
    </Layout>
  );
}
