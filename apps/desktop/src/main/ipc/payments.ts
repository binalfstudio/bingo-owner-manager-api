import { ipcMain } from 'electron';
import { prisma } from '@bingo-owner/database';

const PAYMENT_METHODS = ['Cash', 'Telebirr', 'CBE Birr', 'Bank Transfer', 'Other'];

export function registerPaymentHandlers() {
  ipcMain.handle('getPayments', async () => {
    try {
      const payments = await prisma.payment.findMany({
        orderBy: { date: 'desc' },
        include: {
          customer: { select: { id: true, hallName: true, ownerName: true } },
          package:  { select: { id: true, name: true, price: true, points: true } }
        }
      });

      const totalRevenue = await prisma.payment.aggregate({ _sum: { amount: true } });

      return {
        success: true,
        payments,
        totalRevenue: totalRevenue._sum.amount ?? 0
      };
    } catch (error) {
      console.error('Error fetching payments:', error);
      return { success: false, error: 'Failed to fetch payments: ' + (error as any).message };
    }
  });

  ipcMain.handle('createPayment', async (_event, data: {
    customerId: string;
    packageId: string;
    amount: number;
    paymentMethod: string;
    date?: string;
    notes?: string;
  }) => {
    try {
      if (!data.customerId)     return { success: false, error: 'Customer is required' };
      if (!data.packageId)      return { success: false, error: 'Package is required' };
      if (!data.amount || data.amount <= 0) return { success: false, error: 'Amount must be greater than 0' };
      if (!data.paymentMethod)  return { success: false, error: 'Payment method is required' };
      if (!PAYMENT_METHODS.includes(data.paymentMethod)) {
        return { success: false, error: 'Invalid payment method' };
      }

      const payment = await prisma.payment.create({
        data: {
          customerId:    data.customerId,
          packageId:     data.packageId,
          amount:        Math.round(data.amount),
          paymentMethod: data.paymentMethod,
          date:          data.date ? new Date(data.date) : new Date(),
          notes:         data.notes?.trim() || null
        },
        include: {
          customer: { select: { id: true, hallName: true, ownerName: true } },
          package:  { select: { id: true, name: true, price: true, points: true } }
        }
      });
      return { success: true, payment };
    } catch (error) {
      console.error('Error creating payment:', error);
      return { success: false, error: 'Failed to create payment: ' + (error as any).message };
    }
  });

  ipcMain.handle('deletePayment', async (_event, id: string) => {
    try {
      await prisma.payment.delete({ where: { id } });
      return { success: true };
    } catch (error) {
      console.error('Error deleting payment:', error);
      return { success: false, error: 'Failed to delete payment: ' + (error as any).message };
    }
  });

  ipcMain.handle('getPaymentMethods', async () => {
    return { success: true, methods: PAYMENT_METHODS };
  });
}
