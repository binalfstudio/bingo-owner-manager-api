import { useState, useEffect } from 'react';
import Layout from '../../components/Layout';

interface Customer {
  id: string; hallName: string; ownerName: string; phone: string;
  location: string; email: string | null; status: string; createdAt: string;
  licenses: any[]; payments: any[]; rechargeCodes: any[];
}
interface CustomersProps { onLogout: () => void; }

const emptyForm = { hallName: '', ownerName: '', phone: '', location: '', email: '', status: 'active' };

export default function Customers({ onLogout }: CustomersProps) {
  const [customers, setCustomers]   = useState<Customer[]>([]);
  const [loading, setLoading]       = useState(true);
  const [showModal, setShowModal]   = useState(false);
  const [editing, setEditing]       = useState<Customer | null>(null);
  const [form, setForm]             = useState(emptyForm);
  const [error, setError]           = useState('');
  const [saving, setSaving]         = useState(false);
  const [search, setSearch]         = useState('');

  useEffect(() => { fetchCustomers(); }, []);

  const fetchCustomers = async () => {
    setLoading(true);
    try {
      const result = await window.electronAPI.getCustomers();
      if (result.success) setCustomers(result.customers ?? []);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  const openCreate = () => {
    setEditing(null); setForm(emptyForm); setError(''); setShowModal(true);
  };
  const openEdit = (c: Customer) => {
    setEditing(c);
    setForm({ hallName: c.hallName, ownerName: c.ownerName, phone: c.phone,
              location: c.location, email: c.email ?? '', status: c.status });
    setError(''); setShowModal(true);
  };
  const closeModal = () => { setShowModal(false); setEditing(null); setForm(emptyForm); setError(''); };

  const handleSave = async () => {
    setError('');
    if (!form.hallName.trim())  { setError('Hall name is required');  return; }
    if (!form.ownerName.trim()) { setError('Owner name is required'); return; }
    if (!form.phone.trim())     { setError('Phone is required');      return; }
    if (!form.location.trim())  { setError('Location is required');   return; }

    setSaving(true);
    try {
      const payload = { ...form, email: form.email || null };
      const result = editing
        ? await window.electronAPI.updateCustomer(editing.id, payload)
        : await window.electronAPI.createCustomer(payload);
      if (result.success) { closeModal(); fetchCustomers(); }
      else setError(result.error ?? 'An error occurred');
    } catch (e) { setError('An unexpected error occurred'); }
    finally { setSaving(false); }
  };

  const handleDelete = async (c: Customer) => {
    if (!confirm(`Delete customer "${c.hallName}"? This will also delete their licenses, payments and recharge codes.`)) return;
    const result = await window.electronAPI.deleteCustomer(c.id);
    if (result.success) fetchCustomers();
    else alert(result.error ?? 'Failed to delete customer');
  };

  const filtered = customers.filter(c =>
    c.hallName.toLowerCase().includes(search.toLowerCase()) ||
    c.ownerName.toLowerCase().includes(search.toLowerCase()) ||
    c.phone.includes(search) ||
    c.location.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <Layout onLogout={onLogout}>
      {/* Header */}
      <header className="bg-white border-b border-gray-200 px-8 py-5 flex items-center justify-between flex-shrink-0">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Customer Management</h1>
          <p className="text-sm text-gray-500 mt-0.5">Manage Bingo Hall operators</p>
        </div>
        <button onClick={openCreate}
          className="bg-blue-600 text-white px-5 py-2.5 rounded-lg text-sm font-medium hover:bg-blue-700 transition">
          + Add Customer
        </button>
      </header>

      <main className="flex-1 overflow-y-auto px-8 py-6">
        {/* Stats */}
        <div className="grid grid-cols-3 gap-5 mb-6">
          <div className="bg-white rounded-lg shadow-sm border border-gray-100 p-5">
            <div className="text-3xl font-bold text-blue-600">{customers.length}</div>
            <div className="text-sm text-gray-500 mt-1">Total Customers</div>
          </div>
          <div className="bg-white rounded-lg shadow-sm border border-gray-100 p-5">
            <div className="text-3xl font-bold text-green-600">{customers.filter(c => c.status === 'active').length}</div>
            <div className="text-sm text-gray-500 mt-1">Active</div>
          </div>
          <div className="bg-white rounded-lg shadow-sm border border-gray-100 p-5">
            <div className="text-3xl font-bold text-red-500">{customers.filter(c => c.status !== 'active').length}</div>
            <div className="text-sm text-gray-500 mt-1">Inactive</div>
          </div>
        </div>

        {/* Search */}
        <div className="mb-4">
          <input type="text" placeholder="Search by hall name, owner, phone, or location..."
            value={search} onChange={e => setSearch(e.target.value)}
            className="w-96 px-4 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none" />
        </div>

        {/* Table */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-100 overflow-hidden">
          {loading ? (
            <div className="py-16 text-center text-gray-400 text-sm">Loading customers...</div>
          ) : filtered.length === 0 ? (
            <div className="py-16 text-center text-gray-400 text-sm">
              {search ? 'No customers match your search.' : 'No customers yet. Add your first customer.'}
            </div>
          ) : (
            <table className="min-w-full divide-y divide-gray-100">
              <thead className="bg-gray-50">
                <tr>
                  {['Hall Name','Owner','Phone','Location','Status','Licenses','Actions'].map(h => (
                    <th key={h} className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filtered.map(c => (
                  <tr key={c.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-6 py-4">
                      <div className="text-sm font-semibold text-gray-900">{c.hallName}</div>
                      {c.email && <div className="text-xs text-gray-400">{c.email}</div>}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-700">{c.ownerName}</td>
                    <td className="px-6 py-4 text-sm text-gray-500">{c.phone}</td>
                    <td className="px-6 py-4 text-sm text-gray-500">{c.location}</td>
                    <td className="px-6 py-4">
                      <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
                        c.status === 'active' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-700'
                      }`}>{c.status}</span>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-500">{c.licenses.length}</td>
                    <td className="px-6 py-4 text-sm">
                      <button onClick={() => openEdit(c)} className="text-blue-600 hover:text-blue-800 font-medium mr-4">Edit</button>
                      <button onClick={() => handleDelete(c)} className="text-red-500 hover:text-red-700 font-medium">Delete</button>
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
                {editing ? 'Edit Customer' : 'Add New Customer'}
              </h2>
            </div>
            <div className="px-6 py-5 space-y-4">
              {error && (
                <div className="bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-3 rounded-lg">{error}</div>
              )}
              {[
                { label: 'Hall Name *',  key: 'hallName',  type: 'text',  placeholder: 'e.g. Addis Bingo Hall' },
                { label: 'Owner Name *', key: 'ownerName', type: 'text',  placeholder: 'e.g. Abebe Kebede' },
                { label: 'Phone *',      key: 'phone',     type: 'text',  placeholder: 'e.g. 0911234567' },
                { label: 'Location *',   key: 'location',  type: 'text',  placeholder: 'e.g. Addis Ababa' },
                { label: 'Email',        key: 'email',     type: 'email', placeholder: 'Optional' },
              ].map(f => (
                <div key={f.key}>
                  <label className="block text-sm font-medium text-gray-700 mb-1">{f.label}</label>
                  <input type={f.type} value={(form as any)[f.key]}
                    onChange={e => setForm({ ...form, [f.key]: e.target.value })}
                    placeholder={f.placeholder}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none" />
                </div>
              ))}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
                <select value={form.status} onChange={e => setForm({ ...form, status: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none">
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                </select>
              </div>
            </div>
            <div className="px-6 py-4 border-t border-gray-100 flex justify-end gap-3">
              <button onClick={closeModal}
                className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition">
                Cancel
              </button>
              <button onClick={handleSave} disabled={saving}
                className="px-5 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 disabled:opacity-50 transition">
                {saving ? 'Saving...' : editing ? 'Save Changes' : 'Add Customer'}
              </button>
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
}
