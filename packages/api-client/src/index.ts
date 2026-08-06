// ─── Types ───────────────────────────────────────────────────────────────────

export interface ApiConfig {
  serverUrl: string;   // e.g. "https://api.bingoowner.com"
  apiKey:    string;   // Bearer token — set once in Settings
  timeout?:  number;   // ms, default 10000
}

export interface ApiResponse<T = unknown> {
  success: boolean;
  data?:   T;
  error?:  string;
  status?: number;
}

export interface SyncCustomerPayload {
  id: string; hallName: string; ownerName: string;
  phone: string; location: string; email: string | null; status: string;
}

export interface SyncLicensePayload {
  id: string; licenseKey: string; customerId: string; status: string;
  activationDate: string | null; expiryDate: string | null;
}

export interface SyncRechargeCodePayload {
  id: string; code: string; customerId: string; packageId: string;
  points: number; status: string; usedAt: string | null;
}

export interface VerifyRechargeRequest  { code: string; licenseKey: string; }
export interface ActivateLicenseRequest { licenseKey: string; machineId: string; }

// ─── ApiClient ───────────────────────────────────────────────────────────────

export class ApiClient {
  private serverUrl: string;
  private apiKey:    string;
  private timeout:   number;

  constructor(config: ApiConfig) {
    this.serverUrl = config.serverUrl.replace(/\/$/, '');
    this.apiKey    = config.apiKey;
    this.timeout   = config.timeout ?? 10_000;
  }

  /** Low-level fetch with auth header, timeout, and error normalisation */
  private async request<T>(
    method: 'GET' | 'POST' | 'PUT' | 'DELETE',
    path:   string,
    body?:  unknown
  ): Promise<ApiResponse<T>> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.timeout);

    try {
      const res = await fetch(`${this.serverUrl}${path}`, {
        method,
        signal:  controller.signal,
        headers: {
          'Content-Type':  'application/json',
          'Authorization': `Bearer ${this.apiKey}`,
        },
        ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
      });

      const json = await res.json().catch(() => ({}));

      if (!res.ok) {
        return {
          success: false,
          status:  res.status,
          error:   (json as any).error ?? `HTTP ${res.status}`,
        };
      }
      return { success: true, status: res.status, data: json as T };
    } catch (err: any) {
      if (err.name === 'AbortError') {
        return { success: false, error: 'Request timed out' };
      }
      return { success: false, error: err.message ?? 'Network error' };
    } finally {
      clearTimeout(timer);
    }
  }

  // ── Health ────────────────────────────────────────────────────────────────

  async ping(): Promise<ApiResponse<{ ok: boolean; version: string }>> {
    return this.request('GET', '/api/health');
  }

  // ── Customers ─────────────────────────────────────────────────────────────

  async syncCustomers(
    customers: SyncCustomerPayload[]
  ): Promise<ApiResponse<{ synced: number }>> {
    return this.request('POST', '/api/sync/customers', { customers });
  }

  // ── Licenses ─────────────────────────────────────────────────────────────

  async syncLicenses(
    licenses: SyncLicensePayload[]
  ): Promise<ApiResponse<{ synced: number }>> {
    return this.request('POST', '/api/sync/licenses', { licenses });
  }

  /** Called by the Bingo Hall Desktop to activate a license */
  async activateLicense(
    payload: ActivateLicenseRequest
  ): Promise<ApiResponse<{ customerId: string; expiryDate: string | null }>> {
    return this.request('POST', '/api/licenses/activate', payload);
  }

  /** Called by the Bingo Hall Desktop to validate an existing activation */
  async validateLicense(
    licenseKey: string
  ): Promise<ApiResponse<{ valid: boolean; status: string; expiryDate: string | null }>> {
    return this.request('GET', `/api/licenses/validate/${licenseKey}`);
  }

  // ── Recharge Codes ────────────────────────────────────────────────────────

  async syncRechargeCodes(
    codes: SyncRechargeCodePayload[]
  ): Promise<ApiResponse<{ synced: number }>> {
    return this.request('POST', '/api/sync/recharge-codes', { codes });
  }

  /** Called by the Bingo Hall Desktop to consume a recharge code */
  async verifyRechargeCode(
    payload: VerifyRechargeRequest
  ): Promise<ApiResponse<{ points: number; packageId: string }>> {
    return this.request('POST', '/api/recharge/verify', payload);
  }
}
