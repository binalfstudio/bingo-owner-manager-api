import { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Login     from './pages/Login';
import Dashboard from './pages/Dashboard';
import Customers from './pages/Customers';
import Packages  from './pages/Packages';
import Licenses  from './pages/Licenses';
import Recharge  from './pages/Recharge';
import Payments  from './pages/Payments';
import Reports   from './pages/Reports';
import Settings  from './pages/Settings';

declare global {
  interface Window {
    electronAPI: {
      // Auth
      login:     (email: string, password: string) => Promise<{ success: boolean; error?: string }>;
      logout:    () => Promise<void>;
      checkAuth: () => Promise<{ authenticated: boolean }>;
      // Dashboard
      getDashboardStats: () => Promise<{ success: boolean; stats?: any; error?: string }>;
      // Customers
      getCustomers:   () => Promise<{ success: boolean; customers?: any[]; error?: string }>;
      createCustomer: (data: any) => Promise<{ success: boolean; customer?: any; error?: string }>;
      updateCustomer: (id: string, data: any) => Promise<{ success: boolean; customer?: any; error?: string }>;
      deleteCustomer: (id: string) => Promise<{ success: boolean; error?: string }>;
      // Packages
      getPackages:   () => Promise<{ success: boolean; packages?: any[]; error?: string }>;
      createPackage: (data: any) => Promise<{ success: boolean; package?: any; error?: string }>;
      updatePackage: (id: string, data: any) => Promise<{ success: boolean; package?: any; error?: string }>;
      deletePackage: (id: string) => Promise<{ success: boolean; error?: string }>;
      // Licenses
      getLicenses:        () => Promise<{ success: boolean; licenses?: any[]; error?: string }>;
      generateLicenseKey: () => Promise<{ success: boolean; key?: string; error?: string }>;
      createLicense:      (data: any) => Promise<{ success: boolean; license?: any; error?: string }>;
      updateLicense:      (id: string, data: any) => Promise<{ success: boolean; license?: any; error?: string }>;
      deleteLicense:      (id: string) => Promise<{ success: boolean; error?: string }>;
      // Recharge Codes
      getRechargeCodes:     () => Promise<{ success: boolean; codes?: any[]; error?: string }>;
      createRechargeCode:   (data: any) => Promise<{ success: boolean; codes?: any[]; error?: string }>;
      markRechargeCodeUsed: (id: string) => Promise<{ success: boolean; code?: any; error?: string }>;
      deleteRechargeCode:   (id: string) => Promise<{ success: boolean; error?: string }>;
      // Payments
      getPayments:       () => Promise<{ success: boolean; payments?: any[]; totalRevenue?: number; error?: string }>;
      createPayment:     (data: any) => Promise<{ success: boolean; payment?: any; error?: string }>;
      deletePayment:     (id: string) => Promise<{ success: boolean; error?: string }>;
      getPaymentMethods: () => Promise<{ success: boolean; methods?: string[]; error?: string }>;
      // Reports
      getReports: () => Promise<{ success: boolean; reports?: any; error?: string }>;
      // Settings
      getSettings:    () => Promise<{ success: boolean; settings?: Record<string, string>; error?: string }>;
      updateSettings: (updates: Record<string, string>) => Promise<{ success: boolean; settings?: Record<string, string>; error?: string }>;
      // Sync
      getSyncStatus: () => Promise<{ success: boolean; status?: { configured: boolean; pendingCustomers: number; pendingLicenses: number; pendingCodes: number; lastSyncAt: string | null }; error?: string }>;
      syncToServer:  () => Promise<{ success: boolean; summary?: { syncedCustomers: number; syncedLicenses: number; syncedCodes: number; errors: string[] }; error?: string }>;
    };
  }
}

function App() {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => { checkAuth(); }, []);

  const checkAuth = async () => {
    try {
      const result = await window.electronAPI.checkAuth();
      setIsAuthenticated(result.authenticated);
    } catch (error) {
      console.error('Auth check failed:', error);
      setIsAuthenticated(false);
    } finally {
      setLoading(false);
    }
  };

  const handleLogin = async (email: string, password: string) => {
    try {
      const result = await window.electronAPI.login(email, password);
      if (result.success) setIsAuthenticated(true);
      return result;
    } catch (err) {
      return { success: false, error: (err as any).message };
    }
  };

  const handleLogout = async () => {
    await window.electronAPI.logout();
    setIsAuthenticated(false);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="text-white text-xl">Loading...</div>
      </div>
    );
  }

  const guard = (element: JSX.Element) =>
    isAuthenticated ? element : <Navigate to="/login" replace />;

  return (
    <Router>
      <Routes>
        <Route path="/login"     element={isAuthenticated ? <Navigate to="/dashboard" replace /> : <Login onLogin={handleLogin} />} />
        <Route path="/dashboard" element={guard(<Dashboard onLogout={handleLogout} />)} />
        <Route path="/customers" element={guard(<Customers onLogout={handleLogout} />)} />
        <Route path="/packages"  element={guard(<Packages  onLogout={handleLogout} />)} />
        <Route path="/licenses"  element={guard(<Licenses  onLogout={handleLogout} />)} />
        <Route path="/recharge"  element={guard(<Recharge  onLogout={handleLogout} />)} />
        <Route path="/payments"  element={guard(<Payments  onLogout={handleLogout} />)} />
        <Route path="/reports"   element={guard(<Reports   onLogout={handleLogout} />)} />
        <Route path="/settings"  element={guard(<Settings  onLogout={handleLogout} />)} />
        <Route path="/" element={<Navigate to={isAuthenticated ? '/dashboard' : '/login'} replace />} />
        <Route path="*" element={<Navigate to={isAuthenticated ? '/dashboard' : '/login'} replace />} />
      </Routes>
    </Router>
  );
}

export default App;
