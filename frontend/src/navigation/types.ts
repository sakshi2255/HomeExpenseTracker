import {
  ExpenseCategory,
  ExpenseRecord,
  MemberProfileCard,
  PaymentSource,
  RoleCode,
  SalaryRecord,
} from '../types/models';

export type AuthStackParamList = {
  ProfileSelection: undefined;
  PasswordLogin: { profile?: MemberProfileCard };
  RegisterFamily: undefined;
  RegisterMember: undefined;
};

export type AdminTabParamList = {
  AdminUsersTab: undefined;
  AdminActivityTab: undefined;
  AdminAccountTab: undefined;
};

export type MainTabParamList = {
  DashboardTab: undefined;
  ExpensesTab: undefined;
  AddTab: undefined;
  DebtTab: undefined;
  SettingsTab: undefined;
};

export type RootStackParamList = {
  MainTabs: undefined;
  AssistedAccess: undefined;
  PinReset: { targetUserId?: number; targetName?: string } | undefined;
  AdminDashboard: undefined;
  HomeExpensesList: undefined;
  AddHomeExpense: { expense?: ExpenseRecord } | undefined;
  HomeExpenseDetail: { id: number };
  PersonalExpensesList: undefined;
  AddPersonalExpense: { expense?: ExpenseRecord } | undefined;
  DebtOverview: undefined;
  MoneyLent: undefined;
  AddMoneyLent: undefined;
  MoneyBorrowed: undefined;
  AddMoneyBorrowed: undefined;
  RepaymentEntry: { debtId: number };
  RepaymentHistory: { debtId: number };
  CashManagement: undefined;
  CashTransactionEntry: { walletId?: number } | undefined;
  PaymentSourcesList: undefined;
  AddPaymentSource: { source?: PaymentSource } | undefined;
  CategoriesList: undefined;
  AddEditCategory: { category?: ExpenseCategory } | undefined;
  MembersList: undefined;
  AddEditMember: {
    member?: {
      id: number;
      fullName: string;
      displayName: string;
      email: string | null;
      phone: string | null;
      roleCode: RoleCode;
      status: 'ACTIVE' | 'INACTIVE' | 'LOCKED';
      preferredLanguage: 'en' | 'gu';
    };
  } | undefined;
  ActivityDashboard: undefined;
  ActivityLogDetail: { id: number };
  MonthlySubmissions: undefined;
  Reports: undefined;
  Passbook: undefined;
  ExportReports: undefined;
  Notifications: undefined;
  ProfileSettings: undefined;
  AppSettings: undefined;
  BackupRestore: undefined;
  AccessDenied: undefined;
  SalaryList: undefined;
  AddEditSalary: { salary?: SalaryRecord } | undefined;
};
