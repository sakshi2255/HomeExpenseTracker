import React, { useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { adminApi, reportsApi } from '../../services/api.service';
import { extractApiErrorMessage } from '../../services/apiClient';
import { COLORS, SPACING, TYPOGRAPHY } from '../../theme/theme';
import { formatINR } from '../../utils/formatters';
import { HeaderBar } from '../../components/navigation/HeaderBar';
import { ErrorState, LoadingState } from '../../components/common/StateComponents';
import { SummaryMetricCard } from '../../components/cards/SummaryCards';
import { CategoryBreakdownChart, SimpleBarChart } from '../../components/charts/SimpleCharts';
import { RootStackParamList } from '../../navigation/types';
import { useLanguage } from '../../context/LanguageContext';

type Props = NativeStackScreenProps<RootStackParamList, 'AdminDashboard'>;

export function AdminDashboardScreen({ navigation }: Props) {
  const { t } = useLanguage();
  const [preset, setPreset] = useState('this_month');

  const dashQuery = useQuery({
    queryKey: ['admin-report-dashboard', preset],
    queryFn: () => reportsApi.getDashboard({ preset }),
  });

  const adminQuery = useQuery({
    queryKey: ['admin-system-dashboard'],
    queryFn: adminApi.getDashboard,
  });

  const isLoading = dashQuery.isLoading || adminQuery.isLoading;
  const error = dashQuery.error || adminQuery.error;

  const refetchAll = () => {
    dashQuery.refetch();
    adminQuery.refetch();
  };

  const summary = dashQuery.data?.summary;
  const counts = adminQuery.data?.counts;

  return (
    <View style={styles.screen}>
      <HeaderBar
        title={t('adminPanel')}
        subtitle="Household Control & Analytics"
        onBack={() => navigation.goBack()}
      />

      <View style={styles.filterRow}>
        {(['today', 'this_week', 'this_month', 'previous_month'] as const).map((p) => (
          <TouchableOpacity
            key={p}
            style={[styles.chip, preset === p && styles.chipActive]}
            onPress={() => setPreset(p)}
          >
            <Text style={[styles.chipText, preset === p && { color: '#FFFFFF' }]}>
              {p.replace('_', ' ').toUpperCase()}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {isLoading ? (
        <LoadingState />
      ) : error ? (
        <ErrorState message={extractApiErrorMessage(error)} onRetry={refetchAll} />
      ) : (
        <ScrollView
          contentContainerStyle={styles.content}
          refreshControl={<RefreshControl refreshing={false} onRefresh={refetchAll} />}
        >
          <View style={styles.grid}>
            <SummaryMetricCard
              title="Household Spend"
              value={formatINR(summary?.householdTotal)}
              icon="home-analytics"
              accentColor={COLORS.primary}
            />
            <SummaryMetricCard
              title="Cash vs Online"
              value={`${formatINR(summary?.cashExpenseTotal)}`}
              subtitle={`Online: ${formatINR(summary?.onlineExpenseTotal)}`}
              icon="credit-card-check"
              accentColor="#0284C7"
            />
            <SummaryMetricCard
              title="Active Members"
              value={`${counts?.activeMembers ?? 0} / ${counts?.registeredMembers ?? 0}`}
              subtitle={`Pending Status: ${counts?.membersPendingSubmission ?? 0}`}
              icon="account-group"
              accentColor={COLORS.success}
              onPress={() => navigation.navigate('MembersList')}
            />
            <SummaryMetricCard
              title="Total Transactions"
              value={String(counts?.totalTransactions ?? 0)}
              subtitle={`Lent: ${formatINR(summary?.outstandingLent)}`}
              icon="database-check"
              accentColor={COLORS.warning}
            />
          </View>

          <View style={styles.adminMenu}>
            {[
              { title: 'Manage Members', icon: 'account-multiple-plus', route: 'MembersList' as const },
              { title: 'Activity & Audit Logs', icon: 'history', route: 'ActivityDashboard' as const },
              { title: 'Categories', icon: 'shape', route: 'CategoriesList' as const },
              { title: 'Payment Sources', icon: 'credit-card-multiple', route: 'PaymentSourcesList' as const },
              { title: 'Monthly Submissions', icon: 'calendar-check', route: 'MonthlySubmissions' as const },
              { title: 'Reports & Export', icon: 'chart-bar', route: 'Reports' as const },
            ].map((item) => (
              <TouchableOpacity
                key={item.title}
                style={styles.menuCard}
                onPress={() => navigation.navigate(item.route)}
              >
                <MaterialCommunityIcons
                  name={item.icon as keyof typeof MaterialCommunityIcons.glyphMap}
                  size={26}
                  color={COLORS.primary}
                />
                <Text style={styles.menuTitle}>{item.title}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <CategoryBreakdownChart
            title="Category-wise Household Expenditure"
            data={dashQuery.data?.categoryBreakdown ?? []}
          />

          <SimpleBarChart
            title="Member-wise Contributions"
            data={(dashQuery.data?.memberContributions ?? []).map(
              (m: { displayName: string; total: number }) => ({
                label: m.displayName,
                value: m.total,
              }),
            )}
          />
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.background },
  filterRow: {
    flexDirection: 'row',
    gap: 8,
    padding: 10,
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    flexWrap: 'wrap',
  },
  chip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: COLORS.surfaceVariant,
  },
  chipActive: { backgroundColor: COLORS.primary },
  chipText: { fontSize: 12, fontWeight: '700', color: COLORS.textSecondary },
  content: { padding: SPACING.md, paddingBottom: 32 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: SPACING.md },
  adminMenu: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: SPACING.md },
  menuCard: {
    width: '48%',
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: SPACING.md,
    alignItems: 'center',
    gap: 8,
  },
  menuTitle: { ...TYPOGRAPHY.body, fontWeight: '700', textAlign: 'center' },
});
