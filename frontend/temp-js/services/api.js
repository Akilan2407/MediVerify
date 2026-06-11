import axios from 'axios';
const API_URL = 'http://localhost:8000/api';
const ROOT_URL = 'http://localhost:8000';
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
    async login(email, password) {
        const res = await api.post('/auth/login', { email, password });
        localStorage.setItem('token', res.data.token);
        localStorage.setItem('user', JSON.stringify({
            user_id: res.data.user_id,
            email: res.data.email,
            user_type: res.data.user_type,
        }));
        return res.data;
    },
    async register(email, password, user_type, full_name) {
        const res = await api.post('/auth/register', { email, password, user_type, full_name });
        localStorage.setItem('token', res.data.token);
        localStorage.setItem('user', JSON.stringify({
            user_id: res.data.user_id,
            email: res.data.email,
            user_type: res.data.user_type,
        }));
        return res.data;
    },
    logout() {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
    },
    getCurrentUser() {
        const userStr = localStorage.getItem('user');
        if (!userStr)
            return null;
        try {
            return JSON.parse(userStr);
        }
        catch {
            return null;
        }
    },
    async getAllUsers() {
        const res = await api.get('/users');
        return res.data;
    },
    async verifyHospital(hospitalId, isVerified) {
        const res = await api.post('/hospitals/verify', { hospital_id: hospitalId, is_verified: isVerified });
        return res.data;
    },
    async updateUserRole(userId, newRole) {
        const res = await api.post('/users/role', { user_id: userId, user_type: newRole });
        return res.data;
    }
};
export const claimsService = {
    async submitClaim(claimData) {
        const res = await api.post('/claims/submit', claimData);
        return res.data;
    },
    async getUserClaims() {
        const res = await api.get('/claims/user');
        return res.data;
    },
    async getClaimDetails(claimId) {
        const res = await api.get(`/claims/${claimId}`);
        return res.data;
    },
    async approveClaim(claimId) {
        const res = await api.post('/claims/approve', { claim_id: claimId });
        return res.data;
    },
    async rejectClaim(claimId, reason) {
        const res = await api.post('/claims/reject', { claim_id: claimId, rejection_reason: reason });
        return res.data;
    },
    async getPricingList() {
        const res = await api.get('/claims/pricing/list');
        return res.data;
    },
    async updatePricingItem(id, standardPrice) {
        const res = await api.post('/claims/pricing/update', { id, standard_price: standardPrice });
        return res.data;
    },
    async getHospitalPerformance() {
        const res = await api.get('/claims/hospitals/performance');
        return res.data;
    }
};
export const ledgerService = {
    // Existing ledger overview
    async getLedgerOverview() {
        const res = await axios.get(`${ROOT_URL}/ledger/audit`);
        return res.data;
    },
    // Deep audit check
    async runDeepAudit() {
        const res = await axios.get(`${ROOT_URL}/audit/report`);
        return res.data;
    },
    // Audit event log viewer
    async getAuditLogs(action) {
        const param = action ? `?action=${action}` : '';
        const res = await axios.get(`${ROOT_URL}/audit/log${param}`);
        // Backend returns { total: X, limit: Y, offset: Z, events: [...] }
        return res.data.events || [];
    },
    // Blockchain verify block by hash
    async verifyBlockHash(hash) {
        const res = await axios.get(`${ROOT_URL}/ledger/verify/${hash}`);
        return res.data;
    }
};
