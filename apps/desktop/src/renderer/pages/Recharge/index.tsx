import { useState, useEffect } from 'react';
import Layout from '../../components/Layout';

interface Customer { id: string; hallName: string; ownerName: string; }
interface Package  { id: string; name: string; points: number; price: number; }
interface RechargeCode {
  id: string; code: string; status: string; points: number;
  createdAt: string; usedAt: string | null;
  customer: { id: string; hallName: string; ownerName: string; };
  package:  { id: string; name: string; points: number; };
}
interface RechargeProps { onLogout: () => void; }

const emptyForm = { customerId: '', packageId: '', count: '1' };

export default function Recharge({ onLogout }: RechargeProps) {
  const [codes, setCodes]           = useState<RechargeCode[]>([]);
  const [customers, setCustomers]   = useState<Customer[]>([]);
  const [packages, setPackages]     = useState<Package[]>([]);
  const [loading, setLoading]       = useState(true);
  const [showModal, setShowModal]   = useState(false);
  const [form, setForm]             = useState(emptyForm);
  const [error, setError]           = useState('');
  const [generating, setGenerating] = useState(false);
  const [search, setSearch]         = useState('');
  const [filterStatus, setFilter]   = useState<'all'|'unused'|'used'>('all');
  const [copied, setCopied]         = useState<string | null>(null);
  const [lastBatch, setLastBatch]   = useState<RechargeCode[]>([]);

  useEffect(() => { fetchAll(); }, []);

  const fetchAll = async () => {
    setLoading(true);
    try {
      const [cr, csr, pkr] = await Promise.all([
        window.electronAPI.getRechargeCodes(),
        window.electronAPI.getCustomers(),
        window.electronAPI.getPackages(),
      ]);
      if (cr.success)  setCodes(cr.codes ?? []);
      if (csr.success) setCustomers(csr.customers ?? []);
      if (pkr.success) setPackages(pkr.packages ?? []);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  const openModal = () => {
    setForm(emptyForm); setError(''); setLastBatch([]); setShowModal(true);
  };
  const closeModal = () => { setShowModal(false); setForm(emptyForm); setError(''); };

  const handleGenerate = async () => {
    setError('');
    if (!form.customerId) { setError('Please select a customer'); return; }
    if (!form.packageId)  { setError('Please select a package');  return; }
    const count = Number(form.count);
    if (isNaN(count) || count < 1 || count > 50) { setError('Count must be between 1 and 50'); return; }

    setGenerating(true);
    try {
      const result = await window.electronAPI.createRechargeCode({
        customerId: form.customerId,
        packageId:  form.packageId,
        count,
      });
      if (result.success) {
        setLastBatch(result.codes ?? []);
        fetchAll();
      } else {
        setError(result.error ?? 'Failed to generate codes');
      }
    } catch (e) { setError('An unexpected error occurred'); }
    finally { setGenerating(false); }
  };

  const handleMarkUsed = async (id: string) => {
    if (!confirm('Mark this code as used? This cannot be undone.')) return;
    const result = await window.electronAPI.markRechargeCodeUsed(id);
    if (result.success) fetchAll();
    else alert(result.error ?? 'Failed to update code');
  };

  const handleDelete = async (id: string, code: string) => {
    if (!confirm(`Delete recharge code ${code}?`)) return;
    const result = await window.electronAPI.deleteRechargeCode(id);
    if (result.success) fetchAll();
    else alert(result.error ?? 'Failed to delete code');
  };

  const copyCode = (code: string) => {
    navigator.clipboard.writeText(code).then(() => {
      setCopied(code);
      setTimeout(() => setCopied(null), 1500);
    });
  };

  const selectedPkg = packages.find(p => p.id === form.packageId);

  const filtered = codes.filter(c => {
    const matchSearch =
      c.code.toLowerCase().includes(search.toLowerCase()) ||
      c.customer.hallName.toLowerCase().includes(search.toLowerCase()) ||
      c.package.name.toLowerCase().includes(search.toLowerCase());
    const matchStatus = filterStatus === 'all' || c.status === filterStatus;
    return matchSearch && matchStatus;
  });

  const counts = {
    all:    codes.length,
    unused: codes.filter(c => c.status === 'unused').length,
    used:   codes.filter(c => c.status === 'used').length,
  };

  return (
    <Layout onLogout={onLogout}>
      <header className="bg-white border-b border-gray-200 px-8 py-5 flex items-center justify-between flex-shrink-0">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Recharge Code System</h1>
          <p className="text-sm text-gray-500 mt-0.5">Generate and manage package recharge codes</p>
        </div>
        <button onClick={openModal}
          className="bg-blue-600 text-white px-5 py-2.5 rounded-lg text-sm font-medium hover:bg-blue-700 transition">
          ⚡ Generate Codes
        </button>
      </header>

      <main className="flex-1 overflow-y-auto px-8 py-6">
        {/* Stats */}
        <div className="grid grid-cols-3 gap-5 mb-6">
          {(['all','unused','used'] as const).map(s => (
            <button key={s} onClick={() => setFilter(s)}
              className={`rounded-lg shadow-sm border p-5 text-left transition ${filterStatus === s ? 'border-blue-500 bg-blue-50' : 'border-gray-100 bg-white hover:border-gray-300'}`}>
              <div className={`text-3xl font-bold ${s === 'unused' ? 'text-teal-600' : s === 'used' ? 'text-gray-500' : 'text-blue-600'}`}>
                {counts[s]}
              </div>
              <div className="text-sm text-gray-500 mt-1">
                {s === 'all' ? 'Total Codes' : s === 'unused' ? 'Available Codes' : 'Used Codes'}
              </div>
            </button>
          ))}
        </div>

        {/* Search */}
        <div className="mb-4">
          <input type="text" placeholder="Search by code, customer, or package..."
            value={search} onChange={e => setSearch(e.target.value)}
            className="w-80 px-4 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none" />
        </div>

        {/* Table */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-100 overflow-hidden">
          {loading ? (
            <div className="py-16 text-center text-gray-400 text-sm">Loading codes...</div>
          ) : filtered.length === 0 ? (
            <div className="py-16 text-center text-gray-400 text-sm">
              {search || filterStatus !== 'all' ? 'No codes match your filter.' : 'No recharge codes yet. Generate your first code.'}
            </div>
          ) : (
            <table className="min-w-full divide-y divide-gray-100">
              <thead className="bg-gray-50">
                <tr>
                  {['Code','Customer','Package','Points','Status','Created','Used At','Actions'].map(h => (
                    <th key={h} className="px-5 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filtered.map(c => (
                  <tr key={c.id} className={`hover:bg-gray-50 transition-colors ${c.status === 'used' ? 'opacity-60' : ''}`}>
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-sm font-bold text-gray-800">{c.code}</span>
                        <button onClick={() => copyCode(c.code)} title="Copy code"
                          className="text-gray-400 hover:text-blue-600 transition text-xs">
                          {copied === c.code ? '✓' : '📋'}
                        </button>
                      </div>
                    </td>
                    <td className="px-5 py-4">
                      <div className="text-sm font-medium text-gray-900">{c.customer.hallName}</div>
                      <div className="text-xs text-gray-400">{c.customer.ownerName}</div>
                    </td>
                    <td className="px-5 py-4 text-sm text-gray-700">{c.package.name}</td>
                    <td className="px-5 py-4 text-sm font-medium text-teal-700">{c.points.toLocaleString()}</td>
                    <td className="px-5 py-4">
                      <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
                        c.status === 'unused' ? 'bg-teal-100 text-teal-800' : 'bg-gray-100 text-gray-600'
                      }`}>{c.status}</span>
                    </td>
                    <td className="px-5 py-4 text-xs text-gray-400">{new Date(c.createdAt).toLocaleDateString()}</td>
                    <td className="px-5 py-4 text-xs text-gray-400">
                      {c.usedAt ? new Date(c.usedAt).toLocaleDateString() : '—'}
                    </td>
                    <td className="px-5 py-4 text-sm whitespace-nowrap">
                      {c.status === 'unused' && (
                        <button onClick={() => handleMarkUsed(c.id)}
                          className="text-orange-500 hover:text-orange-700 font-medium mr-3">Mark Used</button>
                      )}
                      {c.status === 'unused' && (
                        <button onClick={() => handleDelete(c.id, c.code)}
                          className="text-red-500 hover:text-red-700 font-medium">Delete</button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </main>

      {/* Generate Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-md mx-4">
            <div className="px-6 py-5 border-b border-gray-100">
              <h2 className="text-lg font-semibold text-gray-900">Generate Recharge Codes</h2>
            </div>
            <div className="px-6 py-5 space-y-4">
              {error && (
                <div className="bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-3 rounded-lg">{error}</div>
              )}

              {lastBatch.length > 0 && (
                <div className="bg-teal-50 border border-teal-200 rounded-lg p-4">
                  <p className="text-sm font-semibold text-teal-800 mb-2">✓ {lastBatch.length} code{lastBatch.length > 1 ? 's' : ''} generated:</p>
                  <div className="space-y-1 max-h-40 overflow-y-auto">
                    {lastBatch.map(rc => (
                      <div key={rc.id} className="flex items-center justify-between">
                        <span className="font-mono text-sm text-teal-900 font-bold">{rc.code}</span>
                        <button onClick={() => copyCode(rc.code)}
                          className="text-xs text-teal-600 hover:text-teal-800 ml-2">
                          {copied === rc.code ? '✓ Copied' : 'Copy'}
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Customer *</label>
                <select value={form.customerId} onChange={e => setForm({ ...form, customerId: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none">
                  <option value="">— Select customer —</option>
                  {customers.map(c => <option key={c.id} value={c.id}>{c.hallName} ({c.ownerName})</option>)}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Package *</label>
                <select value={form.packageId} onChange={e => setForm({ ...form, packageId: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none">
                  <option value="">— Select package —</option>
                  {packages.map(p => <option key={p.id} value={p.id}>{p.name} — {p.points.toLocaleString()} pts / {p.price.toLocaleString()} Birr</option>)}
                </select>
                {selectedPkg && (
                  <p className="text-xs text-gray-400 mt-1">Each code will carry {selectedPkg.points.toLocaleString()} points</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Number of Codes (1–50)</label>
                <input type="number" min="1" max="50" value={form.count}
                  onChange={e => setForm({ ...form, count: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none" />
              </div>
            </div>

            <div className="px-6 py-4 border-t border-gray-100 flex justify-end gap-3">
              <button onClick={closeModal}
                className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition">
                {lastBatch.length > 0 ? 'Close' : 'Cancel'}
              </button>
              <button onClick={handleGenerate} disabled={generating}
                className="px-5 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 disabled:opacity-50 transition">
                {generating ? 'Generating...' : 'Generate'}
              </button>
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
}
