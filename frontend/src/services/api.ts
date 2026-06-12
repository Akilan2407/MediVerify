import axios from 'axios';
import {
  User,
  Claim,
  PricingItem,
  HospitalPerformanceRow,
  AuditEvent,
  AddBillResponse,
  LedgerAuditResponse,
  LedgerVerifyResponse,
  DeepAuditResponse,
} from '../types';

const ROOT_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:8000';
const API_URL = `${ROOT_URL}/api`;

export const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Attach JWT token automatically
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token && config.headers) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
}, (error) => {
  return Promise.reject(error);
});

export const authService = {
  async login(email: string, password: string): Promise<{ success: boolean; token: string; user_id: string; email: string; user_type: User['user_type']; full_name: string; is_verified: boolean }> {
    const res = await api.post('/auth/login', { email, password });
    localStorage.setItem('token', res.data.token);
    localStorage.setItem('user', JSON.stringify({
      user_id: res.data.user_id,
      email: res.data.email,
      user_type: res.data.user_type,
      full_name: res.data.full_name,
      is_verified: res.data.is_verified,
    }));
    return res.data;
  },

  async register(email: string, password: string, user_type: string, full_name: string): Promise<any> {
    const res = await api.post('/auth/register', { email, password, user_type, full_name });
    localStorage.setItem('token', res.data.token);
    localStorage.setItem('user', JSON.stringify({
      user_id: res.data.user_id,
      email: res.data.email,
      user_type: res.data.user_type,
      full_name: res.data.full_name,
      is_verified: res.data.is_verified,
    }));
    return res.data;
  },

  logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
  },

  getCurrentUser(): User | null {
    const userStr = localStorage.getItem('user');
    if (!userStr) return null;
    try {
      return JSON.parse(userStr);
    } catch {
      return null;
    }
  },

  async getAllUsers(): Promise<User[]> {
    const res = await api.get('/users');
    return res.data;
  },

  async getHospitals(): Promise<User[]> {
    const res = await api.get('/hospitals');
    return res.data;
  },

  async verifyHospital(hospitalId: string, isVerified: boolean): Promise<any> {
    const res = await api.post('/hospitals/verify', { hospital_id: hospitalId, is_verified: isVerified });
    return res.data;
  },

  async updateUserRole(userId: string, newRole: string): Promise<any> {
    const res = await api.post('/users/role', { user_id: userId, user_type: newRole });
    return res.data;
  }
};

export const claimsService = {
  async submitClaim(claimData: { patient_id: string; hospital_id: string; total_amount: number; bill_items: any[] }): Promise<any> {
    const res = await api.post('/claims/submit', claimData);
    return res.data;
  },

  async getUserClaims(): Promise<Claim[]> {
    const res = await api.get('/claims/user');
    return res.data;
  },

  async getClaimDetails(claimId: string): Promise<Claim> {
    const res = await api.get(`/claims/${claimId}`);
    return res.data;
  },

  async approveClaim(claimId: string): Promise<any> {
    const res = await api.post('/claims/approve', { claim_id: claimId });
    return res.data;
  },

  async rejectClaim(claimId: string, reason: string): Promise<any> {
    const res = await api.post('/claims/reject', { claim_id: claimId, rejection_reason: reason });
    return res.data;
  },

  async getPricingList(): Promise<PricingItem[]> {
    const res = await api.get('/claims/pricing/list');
    return res.data;
  },

  async updatePricingItem(id: number, standardPrice: number): Promise<any> {
    const res = await api.post('/claims/pricing/update', { id, standard_price: standardPrice });
    return res.data;
  },

  async getHospitalPerformance(): Promise<HospitalPerformanceRow[]> {
    const res = await api.get('/claims/hospitals/performance');
    return res.data;
  }
};

export const ledgerService = {
  async addBillToLedger(bill: Record<string, unknown>): Promise<AddBillResponse> {
    const res = await axios.post(`${ROOT_URL}/ledger/add`, { bill });
    return res.data;
  },

  // Existing ledger overview
  async getLedgerOverview(): Promise<LedgerAuditResponse> {
    const res = await axios.get(`${ROOT_URL}/ledger/audit`);
    return res.data;
  },

  // Deep audit check
  async runDeepAudit(): Promise<DeepAuditResponse> {
    const res = await axios.get(`${ROOT_URL}/audit/report`);
    return res.data;
  },

  // Audit event log viewer
  async getAuditLogs(action?: string): Promise<AuditEvent[]> {
    const param = action ? `?action=${action}` : '';
    const res = await axios.get(`${ROOT_URL}/audit/log${param}`);
    // Backend returns { total: X, limit: Y, offset: Z, events: [...] }
    return res.data.events || [];
  },

  // Blockchain verify block by hash
  async verifyBlockHash(hash: string): Promise<LedgerVerifyResponse> {
    const res = await axios.get(`${ROOT_URL}/ledger/verify/${hash}`);
    return res.data;
  }
};
