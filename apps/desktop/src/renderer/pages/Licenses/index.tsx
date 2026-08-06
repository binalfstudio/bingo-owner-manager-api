import { useState, useEffect } from 'react';
import Layout from '../../components/Layout';

interface Customer { id: string; hallName: string; ownerName: string; }
interface License {
  id: string; licenseKey: string; customerId: string; status: string;
  activationDate: string | null; expiryDate: string | null; createdAt: string;
  customer: Customer;
}
interface LicensesProps { onLogout: () => void; }

const statusOptions = ['active', 'disabled', 'expired'];
const emptyForm = { customerId: '', licenseKey: '', status: 'active', activationDate: '', expiryDate: '' };

export default function Licenses({ onLogout }: LicensesProps) {
  const [licenses, setLicenses]     = useState<License[]>([]);
  const [customers, setCustomers]   = useState<Customer[]>([]);
  const [loading, setLoading]       = useState(true);
  const [showModal, setShowModal]   = useState(false);
  const [editing, setEditing]       = useState<License | null>(null);
  const [form, setForm]             = useState(emptyForm);
  const [error, setError]           = useState('');
  const [saving, setSaving]         = useState(false);
  const [search, setSearch]         = useState('');
  const [filterStatus, setFilter]   = useState('all');

  useEffect(() => { fetchAll(); }, []);

  const fetchAll = async () => {
    setLoading(true);
    try {
      const [lr, cr] = await Promise.all([
        window.electronAPI.getLicenses(),
        window.electronAPI.getCustomers(),
      ]);
      if (lr.success) setLicenses(lr.licenses ?? []);
      if (cr.success) setCustomers(cr.customers ?? []);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  const openCreate = () => {
    setEditing(null); setForm(emptyForm); setError(''); setShowModal(true);
  };

  const openEdit = (lic: License) => {
    setEditing(lic);
    setForm({
      customerId: lic.customerId,
      licenseKey: lic.licenseKey,
      status: lic.status,
      activationDate: lic.activationDate ? lic.activationDate.slice(0, 10) : '',
      expiryDate: lic.expiryDate ? lic.expiryDate.slice(0, 10) : '',
    });
    setError(''); setShowModal(true);
  };

  const closeModal = () => { setShowModal(false); setEditing(null); setForm(emptyForm); setError(''); };

  const handleGenerate = async () => {
    const result = await window.electronAPI.generateLicenseKey();
    if (result.success && result.key) setForm(f => ({ ...f, licenseKey: result.key! }));
  };

  const handleSave = async () => {
    setError('');
    if (!form.customerId) { setError('Please select a customer'); return; }
    setSaving(true);
    try {
      const payload = {
        customerId:     form.customerId,
        licenseKey:     form.licenseKey.trim() || undefined,
        status:         form.status,
        activationDate: form.activationDate || undefined,
        expiryDate:     form.expiryDate || undefined,
      };
      const result = editing
        ? await window.electronAPI.updateLicense(editing.id, payload)
        : await window.electronAPI.createLicense(payload);
      if (result.success) { closeModal(); fetchAll(); }
      else setError(result.error ?? 'An error occurred');
    } catch (e) { setError('An unexpected error occurred'); }
    finally { setSaving(false); }
  };

  const handleDelete = async (lic: License) => {
    if (!confirm(`Delete license ${lic.licenseKey}?`)) return;
    const result = await window.electronAPI.deleteLicense(lic.id);
    if (result.success) fetchAll();
    else alert(result.error ?? 'Failed to delete');
  };

  const statusColor: Record<string, string> = {
    active:   'bg-green-100 text-green-800',
    disabled: 'bg-gray-100 text-gray-600',
    expired:  'bg-red-100 text-red-700',
  };

  const filtered = licenses.filter(l => {
    const matchSearch =
      l.licenseKey.toLowerCase().includes(search.toLowerCase()) ||
      l.customer.hallName.toLowerCase().includes(search.toLowerCase()) ||
      l.customer.ownerName.toLowerCase().includes(search.toLowerCase());
    const matchStatus = filterStatus === 'all' || l.status === filterStatus;
    return matchSearch && matchStatus;
  });

  const counts = {
    all:      licenses.length,
    active:   licenses.filter(l => l.status === 'active').length,
    expired:  licenses.filter(l => l.status === 'expired').length,
    disabled: licenses.filter(l => l.status === 'disabled').length,
  };

  return (
    <Layout onLogout={onLogout}>
      {/* Header */}
      <header className="bg-white border-b border-gray-200 px-8 py-5 flex items-center justify-between flex-shrink-0">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">License Management</h1>
          <p className="text-sm text-gray-500 mt-0.5">Issue and manage Bingo Hall Desktop licenses</p>
        </div>
        <button onClick={openCreate}
          className="bg-blue-600 text-white px-5 py-2.5 rounded-lg text-sm font-medium hover:bg-blue-700 transition">
          + New License
        </button>
      </header>

      <main className="flex-1 overflow-y-auto px-8 py-6">
        {/* Stats */}
        <div className="grid grid-cols-4 gap-5 mb-6">
          {(['all','active','expired','disabled'] as const).map(s => (
            <button key={s} onClick={() => setFilter(s)}
              className={`rounded-lg shadow-sm border p-5 text-left transition ${filterStatus === s ? 'border-blue-500 bg-blue-50' : 'border-gray-100 bg-white hover:border-gray-300'}`}>
              <div className={`text-3xl font-bold ${s === 'active' ? 'text-green-600' : s === 'expired' ? 'text-red-500' : s === 'disabled' ? 'text-gray-500' : 'text-blue-600'}`}>
                {counts[s]}
              </div>
              <div className="text-sm text-gray-500 mt-1 capitalize">{s === 'all' ? 'Total Licenses' : `${s} Licenses`}</div>
            </button>
          ))}
        </div>

        {/* Search */}
        <div className="mb-4">
          <input type="text" placeholder="Search by key, hall name, or owner..."
            value={search} onChange={e => setSearch(e.target.value)}
            className="w-80 px-4 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none" />
        </div>

        {/* Table */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-100 overflow-hidden">
          {loading ? (
            <div className="py-16 text-center text-gray-400 text-sm">Loading licenses...</div>
          ) : filtered.length === 0 ? (
            <div className="py-16 text-center text-gray-400 text-sm">
              {search || filterStatus !== 'all' ? 'No licenses match your filter.' : 'No licenses yet.'}
            </div>
          ) : (
            <table className="min-w-full divide-y divide-gray-100">
              <thead className="bg-gray-50">
                <tr>
                  {['License Key','Customer','Status','Activation','Expiry','Actions'].map(h => (
                    <th key={h} className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filtered.map(lic => (
                  <tr key={lic.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-6 py-4">
                      <span className="font-mono text-sm font-semibold text-gray-800">{lic.licenseKey}</span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm font-medium text-gray-900">{lic.customer.hallName}</div>
                      <div className="text-xs text-gray-400">{lic.customer.ownerName}</div>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${statusColor[lic.status] ?? 'bg-gray-100 text-gray-600'}`}>
                        {lic.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-500">
                      {lic.activationDate ? new Date(lic.activationDate).toLocaleDateString() : '—'}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-500">
                      {lic.expiryDate ? new Date(lic.expiryDate).toLocaleDateString() : 'No expiry'}
                    </td>
                    <td className="px-6 py-4 text-sm">
                      <button onClick={() => openEdit(lic)} className="text-blue-600 hover:text-blue-800 font-medium mr-4">Edit</button>
                      <button onClick={() => handleDelete(lic)} className="text-red-500 hover:text-red-700 font-medium">Delete</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </main>

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-md mx-4">
            <div className="px-6 py-5 border-b border-gray-100">
              <h2 className="text-lg font-semibold text-gray-900">
                {editing ? 'Edit License' : 'Issue New License'}
              </h2>
            </div>
            <div className="px-6 py-5 space-y-4">
              {error && (
                <div className="bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-3 rounded-lg">{error}</div>
              )}

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Customer *</label>
                <select value={form.customerId} onChange={e => setForm({ ...form, customerId: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none">
                  <option value="">— Select customer —</option>
                  {customers.map(c => (
                    <option key={c.id} value={c.id}>{c.hallName} ({c.ownerName})</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">License Key</label>
                <div className="flex gap-2">
                  <input type="text" value={form.licenseKey}
                    onChange={e => setForm({ ...form, licenseKey: e.target.value })}
                    placeholder="Auto-generated if empty"
                    className="flex-1 px-3 py-2 border border-gray-300 rounded-lg text-sm font-mono focus:ring-2 focus:ring-blue-500 outline-none" />
                  <button onClick={handleGenerate} type="button"
                    className="px-3 py-2 bg-gray-100 text-gray-700 rounded-lg text-sm hover:bg-gray-200 transition whitespace-nowrap">
                    Generate
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
                <select value={form.status} onChange={e => setForm({ ...form, status: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none">
                  {statusOptions.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Activation Date</label>
                  <input type="date" value={form.activationDate}
                    onChange={e => setForm({ ...form, activationDate: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Expiry Date</label>
                  <input type="date" value={form.expiryDate}
                    onChange={e => setForm({ ...form, expiryDate: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none" />
                </div>
              </div>
            </div>

            <div className="px-6 py-4 border-t border-gray-100 flex justify-end gap-3">
              <button onClick={closeModal}
                className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition">
                Cancel
              </button>
              <button onClick={handleSave} disabled={saving}
                className="px-5 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 disabled:opacity-50 transition">
                {saving ? 'Saving...' : editing ? 'Save Changes' : 'Issue License'}
              </button>
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
}
