import { useState, useEffect } from 'react';
import Layout from '../../components/Layout';

interface Customer { id: string; hallName: string; ownerName: string; }
interface Package  { id: string; name: string; price: number; points: number; }
interface Payment {
  id: string; amount: number; paymentMethod: string; date: string; notes: string | null;
  customer: { id: string; hallName: string; ownerName: string; };
  package:  { id: string; name: string; price: number; points: number; };
}
interface PaymentsProps { onLogout: () => void; }

const emptyForm = { customerId: '', packageId: '', amount: '', paymentMethod: '', date: '', notes: '' };
const METHODS   = ['Cash', 'Telebirr', 'CBE Birr', 'Bank Transfer', 'Other'];

export default function Payments({ onLogout }: PaymentsProps) {
  const [payments, setPayments]     = useState<Payment[]>([]);
  const [totalRevenue, setTotal]    = useState(0);
  const [customers, setCustomers]   = useState<Customer[]>([]);
  const [packages, setPackages]     = useState<Package[]>([]);
  const [loading, setLoading]       = useState(true);
  const [showModal, setShowModal]   = useState(false);
  const [form, setForm]             = useState(emptyForm);
  const [error, setError]           = useState('');
  const [saving, setSaving]         = useState(false);
  const [search, setSearch]         = useState('');
  const [filterMethod, setFilterM]  = useState('all');

  useEffect(() => { fetchAll(); }, []);

  const fetchAll = async () => {
    setLoading(true);
    try {
      const [pr, csr, pkr] = await Promise.all([
        window.electronAPI.getPayments(),
        window.electronAPI.getCustomers(),
        window.electronAPI.getPackages(),
      ]);
      if (pr.success)  { setPayments(pr.payments ?? []); setTotal(pr.totalRevenue ?? 0); }
      if (csr.success) setCustomers(csr.customers ?? []);
      if (pkr.success) setPackages(pkr.packages ?? []);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  const openModal = () => {
    setForm({ ...emptyForm, date: new Date().toISOString().slice(0,10) });
    setError(''); setShowModal(true);
  };
  const closeModal = () => { setShowModal(false); setForm(emptyForm); setError(''); };

  // Auto-fill amount from package price when package is selected
  const handlePackageChange = (packageId: string) => {
    const pkg = packages.find(p => p.id === packageId);
    setForm(f => ({ ...f, packageId, amount: pkg ? String(pkg.price) : f.amount }));
  };

  const handleSave = async () => {
    setError('');
    if (!form.customerId)     { setError('Customer is required');       return; }
    if (!form.packageId)      { setError('Package is required');        return; }
    if (!form.amount)         { setError('Amount is required');         return; }
    if (!form.paymentMethod)  { setError('Payment method is required'); return; }
    const amount = Number(form.amount);
    if (isNaN(amount) || amount <= 0) { setError('Amount must be a positive number'); return; }

    setSaving(true);
    try {
      const result = await window.electronAPI.createPayment({
        customerId:    form.customerId,
        packageId:     form.packageId,
        amount,
        paymentMethod: form.paymentMethod,
        date:          form.date || undefined,
        notes:         form.notes || undefined,
      });
      if (result.success) { closeModal(); fetchAll(); }
      else setError(result.error ?? 'An error occurred');
    } catch (e) { setError('An unexpected error occurred'); }
    finally { setSaving(false); }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this payment record? This action cannot be undone.')) return;
    const result = await window.electronAPI.deletePayment(id);
    if (result.success) fetchAll();
    else alert(result.error ?? 'Failed to delete payment');
  };

  const methodColor: Record<string, string> = {
    'Cash':           'bg-green-100 text-green-800',
    'Telebirr':       'bg-blue-100 text-blue-800',
    'CBE Birr':       'bg-purple-100 text-purple-800',
    'Bank Transfer':  'bg-orange-100 text-orange-800',
    'Other':          'bg-gray-100 text-gray-600',
  };

  const allMethods = ['all', ...METHODS];

  const filtered = payments.filter(p => {
    const matchSearch =
      p.customer.hallName.toLowerCase().includes(search.toLowerCase()) ||
      p.package.name.toLowerCase().includes(search.toLowerCase()) ||
      p.paymentMethod.toLowerCase().includes(search.toLowerCase());
    const matchMethod = filterMethod === 'all' || p.paymentMethod === filterMethod;
    return matchSearch && matchMethod;
  });

  const filteredTotal = filtered.reduce((s, p) => s + p.amount, 0);

  return (
    <Layout onLogout={onLogout}>
      <header className="bg-white border-b border-gray-200 px-8 py-5 flex items-center justify-between flex-shrink-0">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Payment Management</h1>
          <p className="text-sm text-gray-500 mt-0.5">Record and track customer payments</p>
        </div>
        <button onClick={openModal}
          className="bg-blue-600 text-white px-5 py-2.5 rounded-lg text-sm font-medium hover:bg-blue-700 transition">
          + Record Payment
        </button>
      </header>

      <main className="flex-1 overflow-y-auto px-8 py-6">
        {/* Stats */}
        <div className="grid grid-cols-4 gap-5 mb-6">
          <div className="bg-white rounded-lg shadow-sm border border-gray-100 p-5">
            <div className="text-3xl font-bold text-blue-600">{payments.length}</div>
            <div className="text-sm text-gray-500 mt-1">Total Payments</div>
          </div>
          <div className="bg-white rounded-lg shadow-sm border border-gray-100 p-5">
            <div className="text-3xl font-bold text-emerald-600">{totalRevenue.toLocaleString()}</div>
            <div className="text-sm text-gray-500 mt-1">Total Revenue (Birr)</div>
          </div>
          <div className="bg-white rounded-lg shadow-sm border border-gray-100 p-5">
            <div className="text-3xl font-bold text-purple-600">
              {filtered.length !== payments.length ? filteredTotal.toLocaleString() : '—'}
            </div>
            <div className="text-sm text-gray-500 mt-1">Filtered Total (Birr)</div>
          </div>
          <div className="bg-white rounded-lg shadow-sm border border-gray-100 p-5">
            <div className="text-3xl font-bold text-orange-500">
              {payments.length > 0 ? Math.round(totalRevenue / payments.length).toLocaleString() : 0}
            </div>
            <div className="text-sm text-gray-500 mt-1">Avg. Payment (Birr)</div>
          </div>
        </div>

        {/* Filters */}
        <div className="flex gap-3 mb-4 flex-wrap">
          <input type="text" placeholder="Search by customer, package, or method..."
            value={search} onChange={e => setSearch(e.target.value)}
            className="w-80 px-4 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none" />
          <select value={filterMethod} onChange={e => setFilterM(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none">
            {allMethods.map(m => <option key={m} value={m}>{m === 'all' ? 'All Methods' : m}</option>)}
          </select>
        </div>

        {/* Table */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-100 overflow-hidden">
          {loading ? (
            <div className="py-16 text-center text-gray-400 text-sm">Loading payments...</div>
          ) : filtered.length === 0 ? (
            <div className="py-16 text-center text-gray-400 text-sm">
              {search || filterMethod !== 'all' ? 'No payments match your filter.' : 'No payments yet. Record your first payment.'}
            </div>
          ) : (
            <table className="min-w-full divide-y divide-gray-100">
              <thead className="bg-gray-50">
                <tr>
                  {['Date','Customer','Package','Amount (Birr)','Method','Notes','Actions'].map(h => (
                    <th key={h} className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filtered.map(p => (
                  <tr key={p.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-6 py-4 text-sm text-gray-500 whitespace-nowrap">
                      {new Date(p.date).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm font-medium text-gray-900">{p.customer.hallName}</div>
                      <div className="text-xs text-gray-400">{p.customer.ownerName}</div>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-700">{p.package.name}</td>
                    <td className="px-6 py-4 text-sm font-semibold text-emerald-700">
                      {p.amount.toLocaleString()}
                    </td>
                    <td className="px-6 py-4">
                      <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${methodColor[p.paymentMethod] ?? 'bg-gray-100 text-gray-600'}`}>
                        {p.paymentMethod}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-400 max-w-xs truncate">{p.notes ?? '—'}</td>
                    <td className="px-6 py-4 text-sm">
                      <button onClick={() => handleDelete(p.id)}
                        className="text-red-500 hover:text-red-700 font-medium">Delete</button>
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot className="bg-gray-50 border-t border-gray-200">
                <tr>
                  <td colSpan={3} className="px-6 py-3 text-sm font-semibold text-gray-700">
                    {filtered.length} record{filtered.length !== 1 ? 's' : ''}
                  </td>
                  <td className="px-6 py-3 text-sm font-bold text-emerald-700">
                    {filteredTotal.toLocaleString()} Birr
                  </td>
                  <td colSpan={3} />
                </tr>
              </tfoot>
            </table>
          )}
        </div>
      </main>

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-md mx-4">
            <div className="px-6 py-5 border-b border-gray-100">
              <h2 className="text-lg font-semibold text-gray-900">Record Payment</h2>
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
                  {customers.map(c => <option key={c.id} value={c.id}>{c.hallName} ({c.ownerName})</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Package *</label>
                <select value={form.packageId} onChange={e => handlePackageChange(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none">
                  <option value="">— Select package —</option>
                  {packages.map(p => <option key={p.id} value={p.id}>{p.name} — {p.price.toLocaleString()} Birr / {p.points.toLocaleString()} pts</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Amount (Birr) *</label>
                <input type="number" min="1" value={form.amount}
                  onChange={e => setForm({ ...form, amount: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Payment Method *</label>
                <select value={form.paymentMethod} onChange={e => setForm({ ...form, paymentMethod: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none">
                  <option value="">— Select method —</option>
                  {METHODS.map(m => <option key={m} value={m}>{m}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Date</label>
                <input type="date" value={form.date} onChange={e => setForm({ ...form, date: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Notes</label>
                <textarea value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })}
                  rows={2} placeholder="Optional notes..."
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none resize-none" />
              </div>
            </div>
            <div className="px-6 py-4 border-t border-gray-100 flex justify-end gap-3">
              <button onClick={closeModal}
                className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition">
                Cancel
              </button>
              <button onClick={handleSave} disabled={saving}
                className="px-5 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 disabled:opacity-50 transition">
                {saving ? 'Saving...' : 'Record Payment'}
              </button>
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
}
