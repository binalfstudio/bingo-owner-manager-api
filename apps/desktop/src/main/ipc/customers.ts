import { ipcMain } from 'electron';
import { authService } from '../services/authService';

export function registerCustomerHandlers() {
  ipcMain.handle('getCustomers', async (_event, params?: { search?: string; status?: string; page?: number; limit?: number }) => {
    try {
      const apiClient = authService.getApiClient();
      if (!apiClient) {
        return { success: false, error: 'API client not initialized' };
      }

      const result = await apiClient.getCustomers(params);
      
      if (result.success && result.data) {
        // Transform API response to match desktop expected format
        const customers = result.data.customers.map(c => ({
          ...c,
          licenses: [], // API doesn't include nested relations
          payments: [], // API doesn't include nested relations
          rechargeCodes: [], // API doesn't include nested relations
        }));
        return { success: true, customers, total: result.data.total };
      } else {
        return { success: false, error: result.error || 'Failed to fetch customers' };
      }
    } catch (error) {
      console.error('Error fetching customers:', error);
      return { success: false, error: 'Failed to fetch customers: ' + (error as any).message };
    }
  });

  ipcMain.handle('createCustomer', async (_event, data: any) => {
    try {
      console.log('createCustomer called with data:', data);
      const apiClient = authService.getApiClient();
      if (!apiClient) {
        console.error('API client not initialized');
        return { success: false, error: 'API client not initialized' };
      }

      console.log('Calling apiClient.createCustomer');
      const result = await apiClient.createCustomer(data);
      console.log('API createCustomer result:', result);
      
      if (result.success && result.data) {
        return { success: true, customer: result.data.customer };
      } else {
        console.error('API createCustomer failed:', result.error);
        return { success: false, error: result.error || 'Failed to create customer' };
      }
    } catch (error) {
      console.error('Error creating customer:', error);
      return { success: false, error: 'Failed to create customer: ' + (error as any).message };
    }
  });

  ipcMain.handle('updateCustomer', async (_event, id: string, data: any) => {
    try {
      const apiClient = authService.getApiClient();
      if (!apiClient) {
        return { success: false, error: 'API client not initialized' };
      }

      const result = await apiClient.updateCustomer(id, data);
      
      if (result.success && result.data) {
        return { success: true, customer: result.data.customer };
      } else {
        return { success: false, error: result.error || 'Failed to update customer' };
      }
    } catch (error) {
      console.error('Error updating customer:', error);
      return { success: false, error: 'Failed to update customer: ' + (error as any).message };
    }
  });

  ipcMain.handle('deleteCustomer', async (_event, id: string) => {
    try {
      const apiClient = authService.getApiClient();
      if (!apiClient) {
        return { success: false, error: 'API client not initialized' };
      }

      const result = await apiClient.deleteCustomer(id);
      
      if (result.success) {
        return { success: true };
      } else {
        return { success: false, error: result.error || 'Failed to delete customer' };
      }
    } catch (error) {
      console.error('Error deleting customer:', error);
      return { success: false, error: 'Failed to delete customer: ' + (error as any).message };
    }
  });
}
