import { ipcMain } from 'electron';
import { prisma } from '@bingo-owner/database';
import bcrypt from 'bcryptjs';

// Simple in-memory auth state
let isAuthenticated = false;
let currentUser: { userId: string; email: string } | null = null;

// currentUser is reserved for future use (e.g. session info endpoints)
void currentUser;

export function registerAuthHandlers() {
  ipcMain.handle('login', async (_event, email: string, password: string) => {
    try {
      console.log('Login attempt for email:', email);
      
      const user = await prisma.ownerUser.findUnique({
        where: { email }
      });

      console.log('User found:', !!user);

      if (!user) {
        console.log('User not found in database');
        return { success: false, error: 'Invalid email or password' };
      }

      const isValidPassword = await bcrypt.compare(password, user.passwordHash);
      console.log('Password valid:', isValidPassword);

      if (!isValidPassword) {
        return { success: false, error: 'Invalid email or password' };
      }

      // Store auth state
      isAuthenticated = true;
      currentUser = { userId: user.id, email: user.email };

      console.log('Login successful');
      return { success: true };
    } catch (error) {
      console.error('Login error:', error);
      return { success: false, error: 'Login failed: ' + (error as any).message };
    }
  });

  ipcMain.handle('logout', async () => {
    try {
      isAuthenticated = false;
      currentUser = null;
      return { success: true };
    } catch (error) {
      console.error('Logout error:', error);
      return { success: false };
    }
  });

  ipcMain.handle('checkAuth', async () => {
    try {
      return { authenticated: isAuthenticated };
    } catch (error) {
      console.error('Auth check error:', error);
      return { authenticated: false };
    }
  });
}
