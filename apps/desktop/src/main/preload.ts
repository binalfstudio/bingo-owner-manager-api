import { contextBridge, ipcRenderer } from 'electron';

contextBridge.exposeInMainWorld('electronAPI', {
  // Auth
  login:     (email: string, password: string) => ipcRenderer.invoke('login', email, password),
  logout:    () => ipcRenderer.invoke('logout'),
  checkAuth: () => ipcRenderer.invoke('checkAuth'),

  // Dashboard
  getDashboardStats: () => ipcRenderer.invoke('getDashboardStats'),

  // Customers
  getCustomers:   () => ipcRenderer.invoke('getCustomers'),
  createCustomer: (data: any) => ipcRenderer.invoke('createCustomer', data),
  updateCustomer: (id: string, data: any) => ipcRenderer.invoke('updateCustomer', id, data),
  deleteCustomer: (id: string) => ipcRenderer.invoke('deleteCustomer', id),

  // Packages
  getPackages:   () => ipcRenderer.invoke('getPackages'),
  createPackage: (data: any) => ipcRenderer.invoke('createPackage', data),
  updatePackage: (id: string, data: any) => ipcRenderer.invoke('updatePackage', id, data),
  deletePackage: (id: string) => ipcRenderer.invoke('deletePackage', id),

  // Licenses
  getLicenses:        () => ipcRenderer.invoke('getLicenses'),
  generateLicenseKey: () => ipcRenderer.invoke('generateLicenseKey'),
  createLicense:      (data: any) => ipcRenderer.invoke('createLicense', data),
  updateLicense:      (id: string, data: any) => ipcRenderer.invoke('updateLicense', id, data),
  deleteLicense:      (id: string) => ipcRenderer.invoke('deleteLicense', id),

  // Recharge Codes
  getRechargeCodes:     () => ipcRenderer.invoke('getRechargeCodes'),
  createRechargeCode:   (data: any) => ipcRenderer.invoke('createRechargeCode', data),
  markRechargeCodeUsed: (id: string) => ipcRenderer.invoke('markRechargeCodeUsed', id),
  deleteRechargeCode:   (id: string) => ipcRenderer.invoke('deleteRechargeCode', id),

  // Payments
  getPayments:       () => ipcRenderer.invoke('getPayments'),
  createPayment:     (data: any) => ipcRenderer.invoke('createPayment', data),
  deletePayment:     (id: string) => ipcRenderer.invoke('deletePayment', id),
  getPaymentMethods: () => ipcRenderer.invoke('getPaymentMethods'),

  // Reports
  getReports: () => ipcRenderer.invoke('getReports'),

  // Settings
  getSettings:    () => ipcRenderer.invoke('getSettings'),
  updateSettings: (updates: Record<string, string>) => ipcRenderer.invoke('updateSettings', updates),

  // Sync
  getSyncStatus: () => ipcRenderer.invoke('getSyncStatus'),
  syncToServer:  () => ipcRenderer.invoke('syncToServer'),
});
