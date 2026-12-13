import { apiClient } from './apiClient';
import {
  ActivityLogRecord,
  AuthenticatedUser,
  CashTransaction,
  CashWallet,
  DebtRecord,
  ExpenseCategory,
  ExpenseRecord,
  HouseholdSettings,
  MemberProfileCard,
  PaymentSource,
  RegisteredHousehold,
  SalaryCreditRecord,
  SalaryRecord,
} from '../types/models';

export const authApi = {
  getHouseholds: async (): Promise<RegisteredHousehold[]> => {
    const res = await apiClient.get('/auth/households');
    return res.data.data;
  },
  getProfiles: async (householdId?: number): Promise<MemberProfileCard[]> => {
    const res = await apiClient.get('/auth/profiles', {
      params: householdId ? { householdId } : undefined,
    });
    return res.data.data;
  },
  verifyFamily: async (payload: { familyName: string; familyPin: string }) => {
    const res = await apiClient.post('/auth/verify-family', payload);
    return res.data.data as {
      household: { id: number; name: string; currency: string };
      members: MemberProfileCard[];
    };
  },
  registerFamily: async (payload: {
    householdName: string;
    familyPin: string;
    currency?: string;
    fullName: string;
    displayName: string;
    email: string;
    phone?: string | null;
    password: string;
    pin?: string;
    preferredLanguage?: 'en' | 'gu';
  }) => {
    const res = await apiClient.post('/auth/register-family', payload);
    return res.data.data as { accessToken: string; refreshToken: string; user: AuthenticatedUser };
  },
  registerMember: async (payload: {
    householdId?: number;
    familyName?: string;
    familyPin: string;
    fullName: string;
    displayName: string;
    email: string;
    phone?: string | null;
    password: string;
    pin?: string;
    preferredLanguage?: 'en' | 'gu';
  }) => {
    const res = await apiClient.post('/auth/register-member', payload);
    return res.data.data as { accessToken: string; refreshToken: string; user: AuthenticatedUser };
  },
  loginWithPassword: async (payload: { userId?: number; email?: string; password: string }) => {
    const res = await apiClient.post('/auth/login', payload);
    return res.data.data as { accessToken: string; refreshToken: string; user: AuthenticatedUser };
  },
  loginWithPin: async (payload: { userId: number; pin: string }) => {
    const res = await apiClient.post('/auth/pin-login', payload);
    return res.data.data as {
      accessToken: string;
      refreshToken: string;
      user: AuthenticatedUser;
      pinResetRequired?: boolean;
    };
  },
  loginWithFamilyPin: async (payload: { userId: number; familyPin: string }) => {
    const res = await apiClient.post('/auth/family-login', payload);
    return res.data.data as {
      accessToken: string;
      refreshToken: string;
      user: AuthenticatedUser;
    };
  },
  logout: async () => {
    await apiClient.post('/auth/logout');
  },
  getMe: async () => {
    const res = await apiClient.get('/auth/me');
    return res.data.data as {
      operator: AuthenticatedUser;
      accountOwner: { id: number; fullName: string; displayName: string; avatarColor: string };
      entryMode: 'SELF' | 'ASSISTED';
    };
  },
  startAssistedAccess: async (payload: { accountOwnerId: number; reason: string }) => {
    const res = await apiClient.post('/auth/assisted-access', payload);
    return res.data.data as {
      accessToken: string;
      entryMode: 'ASSISTED';
      accountOwner: { id: number; displayName: string; fullName: string; avatarColor: string };
    };
  },
  endAssistedAccess: async () => {
    const res = await apiClient.post('/auth/end-assisted-access');
    return res.data.data as { accessToken: string; entryMode: 'SELF'; accountOwnerId: number };
  },
  resetPin: async (payload: { targetUserId?: number; currentPassword?: string; newPin: string }) => {
    const res = await apiClient.post('/auth/reset-pin', payload);
    return res.data.data;
  },
  resetFamilyPin: async (payload: {
    currentFamilyPin?: string;
    currentPassword?: string;
    newFamilyPin: string;
  }) => {
    const res = await apiClient.post('/auth/reset-family-pin', payload);
    return res.data.data as { householdId: number; updated: boolean };
  },
};

export const expensesApi = {
  listHome: async (params?: Record<string, unknown>) => {
    const res = await apiClient.get('/home-expenses', { params });
    return res.data as { data: ExpenseRecord[]; meta: { page: number; total: number; totalPages: number } };
  },
  getHomeById: async (id: number): Promise<ExpenseRecord> => {
    const res = await apiClient.get(`/home-expenses/${id}`);
    return res.data.data;
  },
  createHome: async (payload: Record<string, unknown>): Promise<ExpenseRecord> => {
    const res = await apiClient.post('/home-expenses', payload);
    return res.data.data;
  },
  updateHome: async (id: number, payload: Record<string, unknown>): Promise<ExpenseRecord> => {
    const res = await apiClient.put(`/home-expenses/${id}`, payload);
    return res.data.data;
  },
  deleteHome: async (id: number) => {
    const res = await apiClient.delete(`/home-expenses/${id}`);
    return res.data.data;
  },
  listPersonal: async (params?: Record<string, unknown>) => {
    const res = await apiClient.get('/personal-expenses', { params });
    return res.data as { data: ExpenseRecord[]; meta: { page: number; total: number; totalPages: number } };
  },
  getPersonalById: async (id: number): Promise<ExpenseRecord> => {
    const res = await apiClient.get(`/personal-expenses/${id}`);
    return res.data.data;
  },
  createPersonal: async (payload: Record<string, unknown>): Promise<ExpenseRecord> => {
    const res = await apiClient.post('/personal-expenses', payload);
    return res.data.data;
  },
  updatePersonal: async (id: number, payload: Record<string, unknown>): Promise<ExpenseRecord> => {
    const res = await apiClient.put(`/personal-expenses/${id}`, payload);
    return res.data.data;
  },
  deletePersonal: async (id: number) => {
    const res = await apiClient.delete(`/personal-expenses/${id}`);
    return res.data.data;
  },
};

export const debtsApi = {
  list: async (params?: { type?: 'LENT' | 'BORROWED'; status?: string; search?: string }): Promise<DebtRecord[]> => {
    const res = await apiClient.get('/debts', { params });
    return res.data.data;
  },
  getById: async (id: number): Promise<DebtRecord> => {
    const res = await apiClient.get(`/debts/${id}`);
    return res.data.data;
  },
  create: async (payload: Record<string, unknown>): Promise<DebtRecord> => {
    const res = await apiClient.post('/debts', payload);
    return res.data.data;
  },
  update: async (id: number, payload: Record<string, unknown>): Promise<DebtRecord> => {
    const res = await apiClient.put(`/debts/${id}`, payload);
    return res.data.data;
  },
  addRepayment: async (debtId: number, payload: Record<string, unknown>) => {
    const res = await apiClient.post(`/debts/${debtId}/repayments`, payload);
    return res.data.data;
  },
  listRepayments: async (debtId: number) => {
    const res = await apiClient.get(`/debts/${debtId}/repayments`);
    return res.data.data;
  },
};

export const cashApi = {
  getOverview: async (): Promise<{ wallets: CashWallet[]; totalCashBalance: number }> => {
    const res = await apiClient.get('/cash');
    return res.data.data;
  },
  getBalance: async (walletId?: number) => {
    const res = await apiClient.get('/cash/balance', { params: walletId ? { walletId } : undefined });
    return res.data.data;
  },
  listTransactions: async (params?: { walletId?: number; page?: number; limit?: number }) => {
    const res = await apiClient.get('/cash/transactions', { params });
    return res.data as { data: CashTransaction[]; meta: { page: number; total: number } };
  },
  createTransaction: async (payload: Record<string, unknown>) => {
    const res = await apiClient.post('/cash/transactions', payload);
    return res.data.data;
  },
  createWallet: async (payload: { name: string; ownerId?: number | null; openingBalance?: number }) => {
    const res = await apiClient.post('/cash/wallets', payload);
    return res.data.data;
  },
  createTransfer: async (payload: Record<string, unknown>) => {
    const res = await apiClient.post('/cash/transfers', payload);
    return res.data.data;
  },
};

export const masterDataApi = {
  listCategories: async (params?: { scope?: string; includeInactive?: boolean; includeArchived?: boolean }): Promise<ExpenseCategory[]> => {
    const res = await apiClient.get('/categories', { params });
    return res.data.data;
  },
  createCategory: async (payload: Record<string, unknown>): Promise<ExpenseCategory> => {
    const res = await apiClient.post('/categories', payload);
    return res.data.data;
  },
  updateCategory: async (id: number, payload: Record<string, unknown>): Promise<ExpenseCategory> => {
    const res = await apiClient.put(`/categories/${id}`, payload);
    return res.data.data;
  },
  updateCategoryStatus: async (id: number, payload: { isActive?: boolean; isArchived?: boolean }) => {
    const res = await apiClient.patch(`/categories/${id}/status`, payload);
    return res.data.data;
  },
  deleteCategory: async (id: number) => {
    const res = await apiClient.delete(`/categories/${id}`);
    return res.data.data;
  },
  listPaymentSources: async (includeInactive = false): Promise<PaymentSource[]> => {
    const res = await apiClient.get('/payment-sources', { params: { includeInactive } });
    return res.data.data;
  },
  createPaymentSource: async (payload: Record<string, unknown>): Promise<PaymentSource> => {
    const res = await apiClient.post('/payment-sources', payload);
    return res.data.data;
  },
  updatePaymentSource: async (id: number, payload: Record<string, unknown>): Promise<PaymentSource> => {
    const res = await apiClient.put(`/payment-sources/${id}`, payload);
    return res.data.data;
  },
  deletePaymentSource: async (id: number) => {
    const res = await apiClient.delete(`/payment-sources/${id}`);
    return res.data.data;
  },
};

export const membersApi = {
  list: async () => {
    const res = await apiClient.get('/members');
    return res.data.data;
  },
  getById: async (id: number) => {
    const res = await apiClient.get(`/members/${id}`);
    return res.data.data;
  },
  create: async (payload: Record<string, unknown>) => {
    const res = await apiClient.post('/members', payload);
    return res.data.data;
  },
  update: async (id: number, payload: Record<string, unknown>) => {
    const res = await apiClient.put(`/members/${id}`, payload);
    return res.data.data;
  },
  updateStatus: async (id: number, status: 'ACTIVE' | 'INACTIVE' | 'LOCKED') => {
    const res = await apiClient.patch(`/members/${id}/status`, { status });
    return res.data.data;
  },
  upsertAssistedGrant: async (ownerId: number, payload: Record<string, unknown>) => {
    const res = await apiClient.post(`/members/${ownerId}/assisted-access`, payload);
    return res.data.data;
  },
  updateMyProfile: async (payload: Record<string, unknown>) => {
    const res = await apiClient.put('/members/me/profile', payload);
    return res.data.data;
  },
};

export const reportsApi = {
  getDashboard: async (params?: { preset?: string; startDate?: string; endDate?: string }) => {
    const res = await apiClient.get('/reports/dashboard', { params });
    return res.data.data;
  },
  getMonthly: async (params?: Record<string, unknown>) => {
    const res = await apiClient.get('/reports/monthly', { params });
    return res.data.data;
  },
  getCategory: async (params?: Record<string, unknown>) => {
    const res = await apiClient.get('/reports/category', { params });
    return res.data.data;
  },
  getMember: async (params?: Record<string, unknown>) => {
    const res = await apiClient.get('/reports/member', { params });
    return res.data.data;
  },
  getPaymentSource: async (params?: Record<string, unknown>) => {
    const res = await apiClient.get('/reports/payment-source', { params });
    return res.data.data;
  },
  getDebt: async () => {
    const res = await apiClient.get('/reports/debt');
    return res.data.data;
  },
  getPassbook: async (params?: Record<string, unknown>) => {
    const res = await apiClient.get('/reports/passbook', { params });
    return res.data.data as {
      summary: { count: number; totalDebit: number; totalCredit: number; netFlow: number };
      rows: Array<{
        id: string;
        date: string;
        entryType: string;
        particulars: string;
        category: string;
        paymentMethod: string;
        paymentSource: string;
        memberName: string;
        operatorName: string;
        entryMode: string;
        debit: number;
        credit: number;
        runningBalance: number;
      }>;
    };
  },
};

export const adminApi = {
  getDashboard: async () => {
    const res = await apiClient.get('/admin/dashboard');
    return res.data.data;
  },
  listActivityLogs: async (params?: Record<string, unknown>) => {
    const res = await apiClient.get('/admin/activity-logs', { params });
    return res.data as { data: ActivityLogRecord[]; meta: { page: number; total: number; totalPages: number } };
  },
  getActivityLogById: async (id: number): Promise<ActivityLogRecord> => {
    const res = await apiClient.get(`/admin/activity-logs/${id}`);
    return res.data.data;
  },
  getMemberActivity: async () => {
    const res = await apiClient.get('/admin/member-activity');
    return res.data.data;
  },
  getSubmissions: async (params?: { year?: number; month?: number }) => {
    const res = await apiClient.get('/admin/submissions', { params });
    return res.data.data;
  },
  confirmSubmission: async (payload: {
    year: number;
    month: number;
    status: 'PENDING' | 'COMPLETED' | 'NO_EXPENSES' | 'NOT_APPLICABLE';
    notes?: string;
    targetUserId?: number;
  }) => {
    const res = await apiClient.post('/admin/submissions/confirm', payload);
    return res.data.data;
  },
  getHouseholdSettings: async (): Promise<HouseholdSettings> => {
    const res = await apiClient.get('/settings/household');
    return res.data.data;
  },
  updateHouseholdSettings: async (payload: Partial<HouseholdSettings>): Promise<HouseholdSettings> => {
    const res = await apiClient.put('/settings/household', payload);
    return res.data.data;
  },
  getBackupSnapshot: async () => {
    const res = await apiClient.get('/settings/backup');
    return res.data.data;
  },
  listNotifications: async () => {
    const res = await apiClient.get('/notifications');
    return res.data.data;
  },
  markNotificationRead: async (id: number) => {
    const res = await apiClient.patch(`/notifications/${id}/read`);
    return res.data.data;
  },
};

export const salariesApi = {
  list: async (): Promise<{ salaries: SalaryRecord[]; credits: SalaryCreditRecord[] }> => {
    const res = await apiClient.get('/salaries');
    return res.data.data;
  },
  create: async (payload: {
    title: string;
    amount: number;
    paymentSourceId: number;
    creditDay?: number | null;
    notes?: string | null;
  }): Promise<SalaryRecord> => {
    const res = await apiClient.post('/salaries', payload);
    return res.data.data;
  },
  update: async (
    id: number,
    payload: Partial<{
      title: string;
      amount: number;
      paymentSourceId: number;
      creditDay: number | null;
      notes: string | null;
      isActive: boolean;
    }>,
  ): Promise<SalaryRecord> => {
    const res = await apiClient.put(`/salaries/${id}`, payload);
    return res.data.data;
  },
  delete: async (id: number) => {
    const res = await apiClient.delete(`/salaries/${id}`);
    return res.data.data;
  },
  credit: async (
    id: number,
    payload?: { amount?: number; paymentSourceId?: number; creditedDate?: string; notes?: string | null },
  ) => {
    const res = await apiClient.post(`/salaries/${id}/credit`, payload ?? {});
    return res.data.data as {
      credit: SalaryCreditRecord;
      paymentSource: PaymentSource;
    };
  },
  deleteCredit: async (creditId: number) => {
    const res = await apiClient.delete(`/salaries/credits/${creditId}`);
    return res.data.data;
  },
};
