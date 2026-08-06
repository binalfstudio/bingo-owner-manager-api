import { ipcMain } from 'electron';
import { prisma } from '@bingo-owner/database';

export function registerCustomerHandlers() {
  ipcMain.handle('getCustomers', async () => {
    try {
      const customers = await prisma.customer.findMany({
        include: {
          licenses: true,
          payments: true,
          rechargeCodes: true
        },
        orderBy: { createdAt: 'desc' }
      });
      return { success: true, customers };
    } catch (error) {
      console.error('Error fetching customers:', error);
      return { success: false, error: 'Failed to fetch customers' };
    }
  });

  ipcMain.handle('createCustomer', async (_event, data: any) => {
    try {
      const customer = await prisma.customer.create({
        data: {
          hallName: data.hallName,
          ownerName: data.ownerName,
          phone: data.phone,
          location: data.location,
          email: data.email || null,
          status: data.status || 'active'
        }
      });
      return { success: true, customer };
    } catch (error) {
      console.error('Error creating customer:', error);
      return { success: false, error: 'Failed to create customer' };
    }
  });

  ipcMain.handle('updateCustomer', async (_event, id: string, data: any) => {
    try {
      const customer = await prisma.customer.update({
        where: { id },
        data: {
          hallName: data.hallName,
          ownerName: data.ownerName,
          phone: data.phone,
          location: data.location,
          email: data.email || null,
          status: data.status
        }
      });
      return { success: true, customer };
    } catch (error) {
      console.error('Error updating customer:', error);
      return { success: false, error: 'Failed to update customer' };
    }
  });

  ipcMain.handle('deleteCustomer', async (_event, id: string) => {
    try {
      await prisma.customer.delete({
        where: { id }
      });
      return { success: true };
    } catch (error) {
      console.error('Error deleting customer:', error);
      return { success: false, error: 'Failed to delete customer' };
    }
  });
}
