import { useState, useEffect } from 'react';
import Layout from '../../components/Layout';

interface Package {
  id: string;
  name: string;
  price: number;
  points: number;
  createdAt: string;
  _count: { payments: number; rechargeCodes: number };
}

interface PackagesProps {
  onLogout: () => void;
}

const emptyForm = { name: '', price: '', points: '' };

export default function Packages({ onLogout }: PackagesProps) {
  const [packages, setPackages]       = useState<Package[]>([]);
  const [loading, setLoading]         = useState(true);
  const [showModal, setShowModal]     = useState(false);
  const [editing, setEditing]         = useState<Package | null>(null);
  const [form, setForm]               = useState(emptyForm);
  const [error, setError]             = useState('');
  const [saving, setSaving]           = useState(false);
  const [search, setSearch]           = useState('');

  useEffect(() => { fetchPackages(); }, []);

  const fetchPackages = async () => {
    setLoading(true);
    try {
      const result = await window.electronAPI.getPackages();
      if (result.success) setPackages(result.packages ?? []);
    } catch (e) {
      console.error('Failed to fetch packages:', e);
    } finally {
      setLoading(false);
    }
  };

  const openCreate = () => {
    setEditing(null);
    setForm(emptyForm);
    setError('');
    setShowModal(true);
  };

  const openEdit = (pkg: Package) => {
    setEditing(pkg);
    setForm({ name: pkg.name, price: String(pkg.price), points: String(pkg.points) });
    setError('');
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditing(null);
    setForm(emptyForm);
    setError('');
  };

  const handleSave = async () => {
    setError('');
    if (!form.name.trim())   { setError('Package name is required'); return; }
    if (!form.price)         { setError('Price is required'); return; }
    if (!form.points)        { setError('Points are required'); return; }
    const price  = Number(form.price);
    const points = Number(form.points);
    if (isNaN(price)  || price  <= 0) { setError('Price must be a positive number');  return; }
    if (isNaN(points) || points <= 0) { setError('Points must be a positive number'); return; }

    setSaving(true);
    try {
      const payload = { name: form.name.trim(), price, points };
      const result = editing
        ? await window.electronAPI.updatePackage(editing.id, payload)
        : await window.electronAPI.createPackage(payload);

      if (result.success) {
        closeModal();
        fetchPackages();
      } else {
        setError(result.error ?? 'An error occurred');
      }
    } catch (e) {
      setError('An unexpected error occurred');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (pkg: Package) => {
    const used = pkg._count.payments + pkg._count.rechargeCodes;
    const warning = used > 0
      ? `This package has ${pkg._count.payments} payment(s) and ${pkg._count.rechargeCodes} recharge code(s). `
      : '';
    if (!confirm(`${warning}Delete package "${pkg.name}"?`)) return;

    const result = await window.electronAPI.deletePackage(pkg.id);
    if (result.success) {
      fetchPackages();
    } else {
      alert(result.error ?? 'Failed to delete package');
    }
  };

  const filtered = packages.filter(p =>
    p.name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <Layout onLogout={onLogout}>
      {/* Page header */}
      <header className="bg-white border-b border-gray-200 px-8 py-5 flex items-center justify-between flex-shrink-0">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Package Management</h1>
          <p className="text-sm text-gray-500 mt-0.5">Create and manage your Bingo software packages</p>
        </div>
        <button
          onClick={openCreate}
          className="bg-blue-600 text-white px-5 py-2.5 rounded-lg text-sm font-medium hover:bg-blue-700 transition"
        >
          + New Package
        </button>
      </header>

      {/* Body */}
      <main className="flex-1 overflow-y-auto px-8 py-6">
        {/* Stats row */}
        <div className="grid grid-cols-3 gap-5 mb-6">
          <div className="bg-white rounded-lg shadow-sm border border-gray-100 p-5">
            <div className="text-3xl font-bold text-blue-600">{packages.length}</div>
            <div className="text-sm text-gray-500 mt-1">Total Packages</div>
          </div>
          <div className="bg-white rounded-lg shadow-sm border border-gray-100 p-5">
            <div className="text-3xl font-bold text-green-600">
              {packages.reduce((s, p) => s + p._count.payments, 0)}
            </div>
            <div className="text-sm text-gray-500 mt-1">Payments Linked</div>
          </div>
          <div className="bg-white rounded-lg shadow-sm border border-gray-100 p-5">
            <div className="text-3xl font-bold text-purple-600">
              {packages.reduce((s, p) => s + p._count.rechargeCodes, 0)}
            </div>
            <div className="text-sm text-gray-500 mt-1">Recharge Codes Linked</div>
          </div>
        </div>

        {/* Search */}
        <div className="mb-4">
          <input
            type="text"
            placeholder="Search packages..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-72 px-4 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
          />
        </div>

        {/* Table */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-100 overflow-hidden">
          {loading ? (
            <div className="py-16 text-center text-gray-400 text-sm">Loading packages...</div>
          ) : filtered.length === 0 ? (
            <div className="py-16 text-center text-gray-400 text-sm">
              {search ? 'No packages match your search.' : 'No packages yet. Create your first package.'}
            </div>
          ) : (
            <table className="min-w-full divide-y divide-gray-100">
              <thead className="bg-gray-50">
                <tr>
                  {['Package Name', 'Price (Birr)', 'Points', 'Payments', 'Recharge Codes', 'Created', 'Actions'].map(h => (
                    <th key={h} className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filtered.map(pkg => (
                  <tr key={pkg.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-6 py-4 text-sm font-semibold text-gray-900">{pkg.name}</td>
                    <td className="px-6 py-4 text-sm text-gray-700 font-medium">
                      {pkg.price.toLocaleString()} <span className="text-gray-400 font-normal">Birr</span>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-700 font-medium">
                      {pkg.points.toLocaleString()} <span className="text-gray-400 font-normal">pts</span>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-500">{pkg._count.payments}</td>
                    <td className="px-6 py-4 text-sm text-gray-500">{pkg._count.rechargeCodes}</td>
                    <td className="px-6 py-4 text-sm text-gray-400">
                      {new Date(pkg.createdAt).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4 text-sm">
                      <button
                        onClick={() => openEdit(pkg)}
                        className="text-blue-600 hover:text-blue-800 font-medium mr-4 transition-colors"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => handleDelete(pkg)}
                        className="text-red-500 hover:text-red-700 font-medium transition-colors"
                      >
                        Delete
                      </button>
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
                {editing ? 'Edit Package' : 'Create New Package'}
              </h2>
            </div>

            <div className="px-6 py-5 space-y-4">
              {error && (
                <div className="bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-3 rounded-lg">
                  {error}
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Package Name</label>
                <input
                  type="text"
                  value={form.name}
                  onChange={e => setForm({ ...form, name: e.target.value })}
                  placeholder="e.g. Gold Package"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Price (Birr)</label>
                <input
                  type="number"
                  min="1"
                  value={form.price}
                  onChange={e => setForm({ ...form, price: e.target.value })}
                  placeholder="e.g. 5000"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Points</label>
                <input
                  type="number"
                  min="1"
                  value={form.points}
                  onChange={e => setForm({ ...form, points: e.target.value })}
                  placeholder="e.g. 50000"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                />
                {form.price && form.points && Number(form.price) > 0 && Number(form.points) > 0 && (
                  <p className="text-xs text-gray-400 mt-1">
                    Rate: {(Number(form.points) / Number(form.price)).toFixed(1)} points per Birr
                  </p>
                )}
              </div>
            </div>

            <div className="px-6 py-4 border-t border-gray-100 flex justify-end gap-3">
              <button
                onClick={closeModal}
                className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition"
              >
                Cancel
              </button>
              <button
                onClick={handleSave}
                disabled={saving}
                className="px-5 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 disabled:opacity-50 transition"
              >
                {saving ? 'Saving...' : editing ? 'Save Changes' : 'Create Package'}
              </button>
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
}
