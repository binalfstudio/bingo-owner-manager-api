import { useState, useEffect } from 'react';
import Layout from '../../components/Layout';

interface SettingsProps { onLogout: () => void; }

const FIELDS = [
  { key: 'businessName',    label: 'Business Name',    type: 'text',     placeholder: 'Bingo Owner Solutions' },
  { key: 'ownerName',       label: 'Owner Name',       type: 'text',     placeholder: 'Your full name' },
  { key: 'businessEmail',   label: 'Business Email',   type: 'email',    placeholder: 'owner@bingoowner.com' },
  { key: 'businessPhone',   label: 'Business Phone',   type: 'text',     placeholder: '+251 9xx xxx xxxx' },
  { key: 'businessAddress', label: 'Business Address', type: 'text',     placeholder: 'Addis Ababa, Ethiopia' },
  { key: 'currency',        label: 'Currency',         type: 'text',     placeholder: 'Birr' },
];

const API_FIELDS = [
  { key: 'serverUrl', label: 'API Server URL', type: 'text',     placeholder: 'https://api.bingoowner.com' },
  { key: 'apiKey',    label: 'API Key',        type: 'password', placeholder: 'Paste your API key here' },
];

export default function Settings({ onLogout }: SettingsProps) {
  const [settings, setSettings]   = useState<Record<string, string>>({});
  const [form, setForm]           = useState<Record<string, string>>({});
  const [loading, setLoading]     = useState(true);
  const [saving, setSaving]       = useState(false);
  const [error, setError]         = useState('');
  const [success, setSuccess]     = useState('');
  const [dirty, setDirty]         = useState(false);
  const [syncStatus, setSyncStatus] = useState<{
    configured: boolean; pendingCustomers: number;
    pendingLicenses: number; pendingCodes: number; lastSyncAt: string | null;
  } | null>(null);
  const [syncing, setSyncing]     = useState(false);
  const [syncResult, setSyncResult] = useState<string>('');

  useEffect(() => { fetchSettings(); }, []);

  const fetchSettings = async () => {
    setLoading(true);
    try {
      const result = await window.electronAPI.getSettings();
      if (result.success && result.settings) {
        setSettings(result.settings);
        setForm(result.settings);
        setDirty(false);
      }
      const ss = await window.electronAPI.getSyncStatus();
      if (ss.success && ss.status) setSyncStatus(ss.status);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  const handleSync = async () => {
    setSyncing(true); setSyncResult('');
    try {
      const result = await window.electronAPI.syncToServer();
      if (result.success && result.summary) {
        const s = result.summary;
        if (s.syncedCustomers === 0 && s.syncedLicenses === 0 && s.syncedCodes === 0 && s.errors.length === 0) {
          setSyncResult('✓ Everything is already synced — no pending items.');
        } else {
          setSyncResult(`✓ Synced: ${s.syncedCustomers} customers, ${s.syncedLicenses} licenses, ${s.syncedCodes} codes`
            + (s.errors.length > 0 ? ` (${s.errors.length} error(s): ${s.errors.join('; ')})` : ''));
        }
      } else {
        setSyncResult('✗ ' + (result.error ?? 'Sync failed'));
      }
      // Refresh sync status
      const ss = await window.electronAPI.getSyncStatus();
      if (ss.success && ss.status) setSyncStatus(ss.status);
    } catch (e) { setSyncResult('✗ Unexpected error'); }
    finally { setSyncing(false); }
  };

  const handleChange = (key: string, value: string) => {
    setForm(f => ({ ...f, [key]: value }));
    setDirty(true);
    setSuccess('');
    setError('');
  };

  const handleSave = async () => {
    setError(''); setSuccess('');
    setSaving(true);
    try {
      // Send all changed fields including API fields
      const updates: Record<string, string> = {};
      [...FIELDS, ...API_FIELDS].forEach(f => {
        if (form[f.key] !== undefined) updates[f.key] = form[f.key];
      });

      const result = await window.electronAPI.updateSettings(updates);
      if (result.success && result.settings) {
        setSettings(result.settings);
        setForm(result.settings);
        setDirty(false);
        setSuccess('Settings saved successfully.');
        setTimeout(() => setSuccess(''), 3000);
        // Refresh sync status so the configured dot updates immediately
        const ss = await window.electronAPI.getSyncStatus();
        if (ss.success && ss.status) setSyncStatus(ss.status);
      } else {
        setError(result.error ?? 'Failed to save settings');
      }
    } catch (e) { setError('An unexpected error occurred'); }
    finally { setSaving(false); }
  };

  const handleReset = () => {
    setForm(settings);
    setDirty(false);
    setError(''); setSuccess('');
  };

  return (
    <Layout onLogout={onLogout}>
      <header className="bg-white border-b border-gray-200 px-8 py-5 flex items-center justify-between flex-shrink-0">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Settings</h1>
          <p className="text-sm text-gray-500 mt-0.5">Manage your business information</p>
        </div>
        <div className="flex gap-3">
          {dirty && (
            <button onClick={handleReset}
              className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition">
              Reset
            </button>
          )}
          <button onClick={handleSave} disabled={saving || !dirty}
            className="px-5 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 disabled:opacity-50 transition">
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </header>

      <main className="flex-1 overflow-y-auto px-8 py-6">
        {loading ? (
          <div className="flex items-center justify-center h-64 text-gray-400 text-sm">Loading settings...</div>
        ) : (
          <div className="max-w-2xl space-y-6">
            {/* Feedback */}
            {error && (
              <div className="bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-3 rounded-lg">{error}</div>
            )}
            {success && (
              <div className="bg-green-50 border border-green-200 text-green-700 text-sm px-4 py-3 rounded-lg">✓ {success}</div>
            )}

            {/* Business Info */}
            <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6">
              <h2 className="text-base font-semibold text-gray-900 mb-5">Business Information</h2>
              <div className="space-y-4">
                {FIELDS.map(field => (
                  <div key={field.key}>
                    <label className="block text-sm font-medium text-gray-700 mb-1">{field.label}</label>
                    <input
                      type={field.type}
                      value={form[field.key] ?? ''}
                      onChange={e => handleChange(field.key, e.target.value)}
                      placeholder={field.placeholder}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition"
                    />
                  </div>
                ))}
              </div>
            </div>

            {/* App Info */}
            <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6">
              <h2 className="text-base font-semibold text-gray-900 mb-4">Application Info</h2>
              <div className="space-y-3 text-sm">
                <div className="flex justify-between py-2 border-b border-gray-50">
                  <span className="text-gray-500">App Version</span>
                  <span className="font-medium text-gray-800">{settings.appVersion ?? '1.0.0'}</span>
                </div>
                <div className="flex justify-between py-2 border-b border-gray-50">
                  <span className="text-gray-500">Database</span>
                  <span className="font-medium text-gray-800">SQLite (Local)</span>
                </div>
                <div className="flex justify-between py-2 border-b border-gray-50">
                  <span className="text-gray-500">API Connection</span>
                  <span className="font-medium text-orange-500">Not connected (future)</span>
                </div>
                <div className="flex justify-between py-2">
                  <span className="text-gray-500">Architecture</span>
                  <span className="font-medium text-gray-800">Offline / Local-first</span>
                </div>
              </div>
            </div>

            {/* API Connection */}
            <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6">
              <h2 className="text-base font-semibold text-gray-900 mb-1">API Server Connection</h2>
              <p className="text-xs text-gray-400 mb-5">
                Connect to the Bingo Owner API Server so Bingo Hall Desktops can activate licenses and verify recharge codes online.
              </p>
              <div className="space-y-4">
                {API_FIELDS.map(field => (
                  <div key={field.key}>
                    <label className="block text-sm font-medium text-gray-700 mb-1">{field.label}</label>
                    <input
                      type={field.type}
                      value={form[field.key] ?? ''}
                      onChange={e => handleChange(field.key, e.target.value)}
                      placeholder={field.placeholder}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition font-mono"
                    />
                  </div>
                ))}
              </div>
              <div className="mt-4 flex items-center gap-2">
                <div className={`w-2.5 h-2.5 rounded-full ${syncStatus?.configured ? 'bg-green-500' : 'bg-gray-300'}`} />
                <span className="text-xs text-gray-500">
                  {syncStatus?.configured ? 'API credentials configured' : 'Not configured — enter serverUrl and apiKey above'}
                </span>
              </div>
            </div>

            {/* Sync Panel */}
            <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6">
              <h2 className="text-base font-semibold text-gray-900 mb-1">Data Sync</h2>
              <p className="text-xs text-gray-400 mb-5">
                Push customers, licenses, and recharge codes to the API Server so Bingo Hall Desktops can look them up.
              </p>

              {syncStatus && (
                <div className="grid grid-cols-3 gap-3 mb-5">
                  {[
                    { label: 'Customers Pending', value: syncStatus.pendingCustomers, color: 'text-blue-600' },
                    { label: 'Licenses Pending',  value: syncStatus.pendingLicenses,  color: 'text-orange-500' },
                    { label: 'Codes Pending',      value: syncStatus.pendingCodes,     color: 'text-purple-600' },
                  ].map(s => (
                    <div key={s.label} className="bg-gray-50 rounded-lg p-3 text-center">
                      <div className={`text-2xl font-bold ${s.color}`}>{s.value}</div>
                      <div className="text-xs text-gray-400 mt-0.5">{s.label}</div>
                    </div>
                  ))}
                </div>
              )}

              {syncStatus?.lastSyncAt && (
                <p className="text-xs text-gray-400 mb-4">
                  Last sync: {new Date(syncStatus.lastSyncAt).toLocaleString()}
                </p>
              )}

              {syncResult && (
                <div className={`text-sm px-4 py-3 rounded-lg mb-4 ${
                  syncResult.startsWith('✓') ? 'bg-green-50 text-green-700 border border-green-200' : 'bg-red-50 text-red-700 border border-red-200'
                }`}>{syncResult}</div>
              )}

              <button
                onClick={handleSync}
                disabled={syncing || !syncStatus?.configured}
                className="px-5 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 disabled:opacity-50 transition"
              >
                {syncing ? 'Syncing...' : '↑ Sync to Server'}
              </button>
              {!syncStatus?.configured && (
                <p className="text-xs text-red-400 mt-2">Configure serverUrl and apiKey above first</p>
              )}
            </div>

            {/* Security */}
            <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6">
              <h2 className="text-base font-semibold text-gray-900 mb-4">Security</h2>
              <div className="text-sm text-gray-500 space-y-2">
                <p>✓ Passwords are hashed with bcrypt (cost factor 10)</p>
                <p>✓ Recharge codes are cryptographically random (crypto.randomBytes)</p>
                <p>✓ License keys are cryptographically random (crypto.randomBytes)</p>
                <p>✓ Context isolation enabled — renderer has no Node.js access</p>
                <p>✓ All IPC inputs validated server-side before database writes</p>
              </div>
            </div>
          </div>
        )}
      </main>
    </Layout>
  );
}
