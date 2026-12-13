import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { COLORS } from '../theme/theme';
import {
  AdminTabParamList,
  AuthStackParamList,
  MainTabParamList,
  RootStackParamList,
} from './types';

// Auth screens (Family PIN only + Email/Password + Register)
import { SplashScreen } from '../screens/authentication/SplashScreen';
import { ProfileSelectionScreen } from '../screens/authentication/ProfileSelectionScreen';
import { PasswordLoginScreen } from '../screens/authentication/PasswordLoginScreen';
import { AssistedAccessScreen } from '../screens/authentication/AssistedAccessScreen';
import { PinResetScreen } from '../screens/authentication/PinResetScreen';
import { RegisterFamilyScreen } from '../screens/authentication/RegisterFamilyScreen';
import { RegisterMemberScreen } from '../screens/authentication/RegisterMemberScreen';

// Dashboard & Quick Add
import { MemberDashboardScreen } from '../screens/dashboard/MemberDashboardScreen';
import { AdminDashboardScreen } from '../screens/dashboard/AdminDashboardScreen';
import { QuickAddHubScreen } from '../screens/dashboard/QuickAddHubScreen';

// Expenses
import { HomeExpensesListScreen } from '../screens/home-expenses/HomeExpensesListScreen';
import { AddHomeExpenseScreen } from '../screens/home-expenses/AddHomeExpenseScreen';
import { HomeExpenseDetailScreen } from '../screens/home-expenses/HomeExpenseDetailScreen';
import { PersonalExpensesListScreen } from '../screens/personal-expenses/PersonalExpensesListScreen';
import { AddPersonalExpenseScreen } from '../screens/personal-expenses/AddPersonalExpenseScreen';

// Debt
import { DebtOverviewScreen } from '../screens/debt-management/DebtOverviewScreen';
import { MoneyLentScreen } from '../screens/debt-management/MoneyLentScreen';
import { MoneyBorrowedScreen } from '../screens/debt-management/MoneyBorrowedScreen';
import {
  AddMoneyBorrowedScreen,
  AddMoneyLentScreen,
} from '../screens/debt-management/AddDebtScreen';
import { RepaymentEntryScreen } from '../screens/debt-management/RepaymentEntryScreen';
import { RepaymentHistoryScreen } from '../screens/debt-management/RepaymentHistoryScreen';

// Cash, Salary & Master Data
import { CashManagementScreen } from '../screens/cash-management/CashManagementScreen';
import { CashTransactionEntryScreen } from '../screens/cash-management/CashTransactionEntryScreen';
import { PaymentSourcesListScreen } from '../screens/payment-sources/PaymentSourcesListScreen';
import { AddPaymentSourceScreen } from '../screens/payment-sources/AddPaymentSourceScreen';
import { SalaryScreen } from '../screens/salary/SalaryScreen';
import { AddEditSalaryScreen } from '../screens/salary/AddEditSalaryScreen';
import { CategoriesListScreen } from '../screens/categories/CategoriesListScreen';
import { AddEditCategoryScreen } from '../screens/categories/AddEditCategoryScreen';
import { MembersListScreen } from '../screens/members/MembersListScreen';
import { AddEditMemberScreen } from '../screens/members/AddEditMemberScreen';

// Activity, Reports & Settings
import { ActivityDashboardScreen } from '../screens/activity/ActivityDashboardScreen';
import { ActivityLogDetailScreen } from '../screens/activity/ActivityLogDetailScreen';
import { MonthlySubmissionsScreen } from '../screens/activity/MonthlySubmissionsScreen';
import { ReportsScreen } from '../screens/reports/ReportsScreen';
import { PassbookScreen } from '../screens/reports/PassbookScreen';
import { ExportReportsScreen } from '../screens/reports/ExportReportsScreen';
import { SettingsHubScreen } from '../screens/settings/SettingsHubScreen';
import { NotificationsScreen } from '../screens/settings/NotificationsScreen';
import { ProfileSettingsScreen } from '../screens/settings/ProfileSettingsScreen';
import { AppSettingsScreen } from '../screens/settings/AppSettingsScreen';
import { BackupRestoreScreen } from '../screens/settings/BackupRestoreScreen';
import { AccessDeniedScreen } from '../screens/settings/AccessDeniedScreen';

const AuthStack = createNativeStackNavigator<AuthStackParamList>();
const Tab = createBottomTabNavigator<MainTabParamList>();
const AdminTab = createBottomTabNavigator<AdminTabParamList>();
const RootStack = createNativeStackNavigator<RootStackParamList>();

function AdminTabs() {
  return (
    <AdminTab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: COLORS.secondary,
        tabBarInactiveTintColor: COLORS.textMuted,
        tabBarStyle: { height: 66, paddingBottom: 8, paddingTop: 6 },
        tabBarLabelStyle: { fontSize: 12, fontWeight: '700' },
      }}
    >
      <AdminTab.Screen
        name="AdminUsersTab"
        component={AdminDashboardScreen}
        options={{
          title: 'Users & App',
          tabBarIcon: ({ color, size }) => (
            <MaterialCommunityIcons name="account-group" color={color} size={size} />
          ),
        }}
      />
      <AdminTab.Screen
        name="AdminActivityTab"
        component={ActivityDashboardScreen}
        options={{
          title: 'Activities',
          tabBarIcon: ({ color, size }) => (
            <MaterialCommunityIcons name="history" color={color} size={size} />
          ),
        }}
      />
      <AdminTab.Screen
        name="AdminAccountTab"
        component={SettingsHubScreen}
        options={{
          title: 'Admin Account',
          tabBarIcon: ({ color, size }) => (
            <MaterialCommunityIcons name="shield-account" color={color} size={size} />
          ),
        }}
      />
    </AdminTab.Navigator>
  );
}

function MainTabs() {
  const { t } = useLanguage();
  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: COLORS.primary,
        tabBarInactiveTintColor: COLORS.textMuted,
        tabBarStyle: { height: 66, paddingBottom: 8, paddingTop: 6 },
        tabBarLabelStyle: { fontSize: 12, fontWeight: '700' },
      }}
    >
      <Tab.Screen
        name="DashboardTab"
        component={MemberDashboardScreen}
        options={{
          title: t('dashboard'),
          tabBarIcon: ({ color, size }) => (
            <MaterialCommunityIcons name="view-dashboard" color={color} size={size} />
          ),
        }}
      />
      <Tab.Screen
        name="ExpensesTab"
        component={HomeExpensesListScreen}
        options={{
          title: t('expenses'),
          tabBarIcon: ({ color, size }) => (
            <MaterialCommunityIcons name="receipt" color={color} size={size} />
          ),
        }}
      />
      <Tab.Screen
        name="AddTab"
        component={QuickAddHubScreen}
        options={{
          title: t('add'),
          tabBarIcon: ({ color, size }) => (
            <MaterialCommunityIcons name="plus-circle" color={color} size={size + 6} />
          ),
        }}
      />
      <Tab.Screen
        name="DebtTab"
        component={DebtOverviewScreen}
        options={{
          title: t('debt'),
          tabBarIcon: ({ color, size }) => (
            <MaterialCommunityIcons name="handshake" color={color} size={size} />
          ),
        }}
      />
      <Tab.Screen
        name="SettingsTab"
        component={SettingsHubScreen}
        options={{
          title: t('settings'),
          tabBarIcon: ({ color, size }) => (
            <MaterialCommunityIcons name="cog" color={color} size={size} />
          ),
        }}
      />
    </Tab.Navigator>
  );
}

export function RootNavigator() {
  const { user, isInitializing, isAdmin } = useAuth();

  if (isInitializing) {
    return <SplashScreen />;
  }

  return (
    <NavigationContainer>
      {!user ? (
        <AuthStack.Navigator screenOptions={{ headerShown: false }}>
          <AuthStack.Screen name="ProfileSelection" component={ProfileSelectionScreen} />
          <AuthStack.Screen name="PasswordLogin" component={PasswordLoginScreen} />
          <AuthStack.Screen name="RegisterFamily" component={RegisterFamilyScreen} />
          <AuthStack.Screen name="RegisterMember" component={RegisterMemberScreen} />
        </AuthStack.Navigator>
      ) : (
        <RootStack.Navigator screenOptions={{ headerShown: false }}>
          <RootStack.Screen name="MainTabs" component={isAdmin ? AdminTabs : MainTabs} />
          <RootStack.Screen name="AssistedAccess" component={AssistedAccessScreen} />
          <RootStack.Screen name="PinReset" component={PinResetScreen} />
          <RootStack.Screen
            name="AdminDashboard"
            component={isAdmin ? AdminDashboardScreen : AccessDeniedScreen}
          />
          <RootStack.Screen name="HomeExpensesList" component={HomeExpensesListScreen} />
          <RootStack.Screen name="AddHomeExpense" component={AddHomeExpenseScreen} />
          <RootStack.Screen name="HomeExpenseDetail" component={HomeExpenseDetailScreen} />
          <RootStack.Screen name="PersonalExpensesList" component={PersonalExpensesListScreen} />
          <RootStack.Screen name="AddPersonalExpense" component={AddPersonalExpenseScreen} />
          <RootStack.Screen name="DebtOverview" component={DebtOverviewScreen} />
          <RootStack.Screen name="MoneyLent" component={MoneyLentScreen} />
          <RootStack.Screen name="AddMoneyLent" component={AddMoneyLentScreen} />
          <RootStack.Screen name="MoneyBorrowed" component={MoneyBorrowedScreen} />
          <RootStack.Screen name="AddMoneyBorrowed" component={AddMoneyBorrowedScreen} />
          <RootStack.Screen name="RepaymentEntry" component={RepaymentEntryScreen} />
          <RootStack.Screen name="RepaymentHistory" component={RepaymentHistoryScreen} />
          <RootStack.Screen name="CashManagement" component={CashManagementScreen} />
          <RootStack.Screen name="CashTransactionEntry" component={CashTransactionEntryScreen} />
          <RootStack.Screen name="PaymentSourcesList" component={PaymentSourcesListScreen} />
          <RootStack.Screen name="AddPaymentSource" component={AddPaymentSourceScreen} />
          <RootStack.Screen name="SalaryList" component={SalaryScreen} />
          <RootStack.Screen name="AddEditSalary" component={AddEditSalaryScreen} />
          <RootStack.Screen name="CategoriesList" component={CategoriesListScreen} />
          <RootStack.Screen name="AddEditCategory" component={AddEditCategoryScreen} />
          <RootStack.Screen name="MembersList" component={MembersListScreen} />
          <RootStack.Screen name="AddEditMember" component={AddEditMemberScreen} />
          <RootStack.Screen
            name="ActivityDashboard"
            component={isAdmin ? ActivityDashboardScreen : AccessDeniedScreen}
          />
          <RootStack.Screen
            name="ActivityLogDetail"
            component={isAdmin ? ActivityLogDetailScreen : AccessDeniedScreen}
          />
          <RootStack.Screen name="MonthlySubmissions" component={MonthlySubmissionsScreen} />
          <RootStack.Screen name="Reports" component={ReportsScreen} />
          <RootStack.Screen name="Passbook" component={PassbookScreen} />
          <RootStack.Screen name="ExportReports" component={ExportReportsScreen} />
          <RootStack.Screen name="Notifications" component={NotificationsScreen} />
          <RootStack.Screen name="ProfileSettings" component={ProfileSettingsScreen} />
          <RootStack.Screen
            name="AppSettings"
            component={isAdmin ? AppSettingsScreen : AccessDeniedScreen}
          />
          <RootStack.Screen
            name="BackupRestore"
            component={isAdmin ? BackupRestoreScreen : AccessDeniedScreen}
          />
          <RootStack.Screen name="AccessDenied" component={AccessDeniedScreen} />
        </RootStack.Navigator>
      )}
    </NavigationContainer>
  );
}
