import React, { useState } from 'react';
import {
  Alert,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { reportsApi, salariesApi } from '../../services/api.service';
import { extractApiErrorMessage } from '../../services/apiClient';
import { usePaymentSources } from '../../hooks/useMasterData';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { COLORS, SPACING, TYPOGRAPHY } from '../../theme/theme';
import { formatINR, formatShortDate } from '../../utils/formatters';
import { HeaderBar } from '../../components/navigation/HeaderBar';
import {
  AccessibleButton,
  AssistedBanner,
  ErrorState,
  LoadingState,
} from '../../components/common/StateComponents';
import { SummaryMetricCard } from '../../components/cards/SummaryCards';
import { ConfirmModal } from '../../components/modals/ConfirmModal';
import { SalaryRecord } from '../../types/models';
import { RootStackParamList } from '../../navigation/types';

type Nav = NativeStackNavigationProp<RootStackParamList>;

const PRESETS = [
  { key: 'today', labelKey: 'today' as const },
  { key: 'this_week', labelKey: 'thisWeek' as const },
  { key: 'this_month', labelKey: 'thisMonth' as const },
  { key: 'previous_month', labelKey: 'previousMonth' as const },
];

export function MemberDashboardScreen() {
  const { user, accountOwner } = useAuth();
  const { t } = useLanguage();
  const navigation = useNavigation<Nav>();
  const queryClient = useQueryClient();
  const [preset, setPreset] = useState('this_month');
  const [salaryConfirm, setSalaryConfirm] = useState<SalaryRecord | null>(null);
  const [salaryNotice, setSalaryNotice] = useState<string | null>(null);

  const { data, isLoading, error, refetch, isRefetching } = useQuery({
    queryKey: ['dashboard', preset, accountOwner?.id],
    queryFn: () => reportsApi.getDashboard({ preset }),
  });

  const salariesQuery = useQuery({
    queryKey: ['salaries', accountOwner?.id ?? user?.id],
    queryFn: salariesApi.list,
  });

  const sourcesQuery = usePaymentSources();

  const creditMut = useMutation({
    mutationFn: (sal: SalaryRecord) => salariesApi.credit(sal.id, {}),
    onSuccess: (res, sal) => {
      queryClient.invalidateQueries({ queryKey: ['salaries'] });
      queryClient.invalidateQueries({ queryKey: ['payment-sources'] });
      queryClient.invalidateQueries({ queryKey: ['passbook'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      setSalaryConfirm(null);
      setSalaryNotice(
        `Credited ${formatINR(sal.amount)} to ${res.paymentSource.nickname} (New Bal: ${formatINR(res.paymentSource.currentBalance)})`,
      );
    },
    onError: (err) => {
      setSalaryConfirm(null);
      Alert.alert('Salary Credit Failed', extractApiErrorMessage(err));
    },
  });

  const primarySalary = salariesQuery.data?.salaries?.[0];
  const accounts = (sourcesQuery.data ?? []).filter((s) => s.type !== 'CASH');

  const handleSalaryCreditedPress = () => {
    if (primarySalary) {
      setSalaryConfirm(primarySalary);
    } else {
      navigation.navigate('SalaryList');
    }
  };

  return (
    <View style={styles.screen}>
      <HeaderBar
        title={`${t('dashboard')}`}
        subtitle={`${accountOwner?.displayName ?? user?.displayName} • ${user?.householdName ?? ''}`}
        rightAction={
          <TouchableOpacity
            onPress={() => navigation.navigate('Notifications')}
            style={{ padding: 6 }}
            accessibilityLabel="Notifications"
          >
            <MaterialCommunityIcons name="bell-outline" size={24} color="#FFFFFF" />
          </TouchableOpacity>
        }
      />
      <AssistedBanner />

      <View style={styles.filterRow}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterScroll}>
          {PRESETS.map((p) => {
            const active = preset === p.key;
            return (
              <TouchableOpacity
                key={p.key}
                style={[styles.presetChip, active && styles.presetChipActive]}
                onPress={() => setPreset(p.key)}
              >
                <Text style={[styles.presetText, active && styles.presetTextActive]}>
                  {t(p.labelKey)}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {isLoading ? (
        <LoadingState />
      ) : error ? (
        <ErrorState message={extractApiErrorMessage(error)} onRetry={refetch} />
      ) : (
        <ScrollView
          contentContainerStyle={styles.content}
          refreshControl={
            <RefreshControl
              refreshing={isRefetching}
              onRefresh={() => {
                refetch();
                salariesQuery.refetch();
                sourcesQuery.refetch();
              }}
            />
          }
        >
          {salaryNotice ? (
            <View style={styles.noticeBanner}>
              <MaterialCommunityIcons name="check-circle" size={18} color={COLORS.success} />
              <Text style={styles.noticeText}>{salaryNotice}</Text>
            </View>
          ) : null}

          <View style={styles.quickActionRow}>
            <View style={{ flex: 1 }}>
              <AccessibleButton
                title={t('quickAddExpense')}
                icon="plus-circle"
                onPress={() => navigation.navigate('AddHomeExpense', {})}
              />
            </View>
            <View style={{ flex: 1 }}>
              <AccessibleButton
                title={
                  primarySalary
                    ? `${t('salaryCredited')} (+${formatINR(primarySalary.amount)})`
                    : t('salaryCredited')
                }
                variant="secondary"
                icon="cash-check"
                loading={creditMut.isPending}
                onPress={handleSalaryCreditedPress}
              />
            </View>
          </View>

          <View style={styles.grid}>
            <SummaryMetricCard
              title={t('householdSpend')}
              value={formatINR(data?.summary?.householdTotal)}
              subtitle={`${data?.summary?.householdCount ?? 0} entries`}
              icon="home-analytics"
              accentColor={COLORS.primary}
              onPress={() => navigation.navigate('HomeExpensesList')}
            />
            <SummaryMetricCard
              title={t('personalSpend')}
              value={formatINR(data?.summary?.personalTotal)}
              icon="account-cash"
              accentColor="#7C3AED"
              onPress={() => navigation.navigate('PersonalExpensesList')}
            />
            {data?.summary?.cashBalance !== null ? (
              <SummaryMetricCard
                title={t('cashBalance')}
                value={formatINR(data?.summary?.cashBalance)}
                icon="cash-multiple"
                accentColor={COLORS.success}
                onPress={() => navigation.navigate('CashManagement')}
              />
            ) : null}
            <SummaryMetricCard
              title={t('outstandingDebt')}
              value={formatINR(
                (data?.summary?.outstandingLent ?? 0) - (data?.summary?.outstandingBorrowed ?? 0),
              )}
              subtitle={`Lent ${formatINR(data?.summary?.outstandingLent)} • Borrowed ${formatINR(data?.summary?.outstandingBorrowed)}`}
              icon="handshake"
              accentColor={COLORS.warning}
              onPress={() => navigation.navigate('DebtOverview')}
            />
          </View>

          {/* Bank & UPI Account Balances */}
          {accounts.length > 0 ? (
            <View style={styles.accountsCard}>
              <View style={styles.accountsHeader}>
                <Text style={styles.sectionTitleNoMargin}>UPI & Bank Account Balances</Text>
                <TouchableOpacity onPress={() => navigation.navigate('PaymentSourcesList')}>
                  <Text style={styles.manageLink}>Manage</Text>
                </TouchableOpacity>
              </View>
              {accounts.map((acc) => (
                <View key={acc.id} style={styles.accRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.accName}>
                      {acc.nickname}
                      {acc.lastFourDigits ? ` ••${acc.lastFourDigits}` : ''}
                    </Text>
                    <Text style={styles.accSub}>
                      {acc.type} • {acc.provider}
                    </Text>
                  </View>
                  <Text style={styles.accBal}>{formatINR(acc.currentBalance)}</Text>
                </View>
              ))}
            </View>
          ) : null}

          <View style={styles.shortcutRow}>
            <TouchableOpacity
              style={styles.shortcutBtn}
              onPress={() => navigation.navigate('SalaryList')}
            >
              <MaterialCommunityIcons name="cash-plus" size={24} color={COLORS.success} />
              <Text style={styles.shortcutText}>{t('salarySection')}</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.shortcutBtn}
              onPress={() => navigation.navigate('Passbook')}
            >
              <MaterialCommunityIcons name="table-large" size={24} color={COLORS.primary} />
              <Text style={styles.shortcutText}>Passbook</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.shortcutBtn}
              onPress={() => navigation.navigate('PaymentSourcesList')}
            >
              <MaterialCommunityIcons name="bank" size={24} color={COLORS.secondary} />
              <Text style={styles.shortcutText}>UPI Balances</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.shortcutBtn}
              onPress={() => navigation.navigate('AssistedAccess')}
            >
              <MaterialCommunityIcons name="account-switch" size={24} color={COLORS.primary} />
              <Text style={styles.shortcutText}>{t('assistedAccess')}</Text>
            </TouchableOpacity>
          </View>

          <Text style={styles.sectionTitle}>{t('recentTransactions')}</Text>
          {(data?.recentHomeExpenses ?? []).length === 0 ? (
            <View style={styles.emptyBox}>
              <Text style={styles.emptyText}>{t('noData')}</Text>
            </View>
          ) : (
            (data?.recentHomeExpenses ?? []).map(
              (item: {
                id: number;
                description: string;
                amount: number;
                expenseDate: string;
                paymentMethod: string;
                category?: { name: string };
                accountOwner?: { displayName: string };
              }) => (
                <TouchableOpacity
                  key={item.id}
                  style={styles.recentRow}
                  onPress={() => navigation.navigate('HomeExpenseDetail', { id: item.id })}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={styles.recentDesc}>{item.description}</Text>
                    <Text style={styles.recentMeta}>
                      {item.category?.name} • {formatShortDate(item.expenseDate)} •{' '}
                      {item.accountOwner?.displayName}
                    </Text>
                  </View>
                  <Text style={styles.recentAmt}>{formatINR(item.amount)}</Text>
                </TouchableOpacity>
              ),
            )
          )}
        </ScrollView>
      )}

      <ConfirmModal
        visible={Boolean(salaryConfirm)}
        title="Confirm Salary Credited"
        message={
          salaryConfirm
            ? `Credit ${formatINR(salaryConfirm.amount)} (${salaryConfirm.title}) to ${salaryConfirm.paymentSource.nickname}? (Current Balance: ${formatINR(salaryConfirm.paymentSource.currentBalance)})`
            : ''
        }
        confirmLabel="Credit Salary"
        onCancel={() => setSalaryConfirm(null)}
        onConfirm={() => salaryConfirm && creditMut.mutate(salaryConfirm)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.background },
  filterRow: { backgroundColor: COLORS.surface, borderBottomWidth: 1, borderBottomColor: COLORS.border },
  filterScroll: { paddingHorizontal: SPACING.md, paddingVertical: 10, gap: 8 },
  presetChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: COLORS.surfaceVariant,
  },
  presetChipActive: { backgroundColor: COLORS.primary },
  presetText: { fontSize: 14, fontWeight: '600', color: COLORS.textSecondary },
  presetTextActive: { color: '#FFFFFF' },
  content: { padding: SPACING.md, paddingBottom: 32 },
  noticeBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.successLight,
    padding: 10,
    borderRadius: 10,
    marginBottom: SPACING.sm,
  },
  noticeText: { flex: 1, fontSize: 13, fontWeight: '700', color: COLORS.secondary },
  quickActionRow: { flexDirection: 'row', gap: 10, marginBottom: SPACING.md },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: SPACING.md },
  accountsCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: SPACING.md,
    marginBottom: SPACING.md,
  },
  accountsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  sectionTitleNoMargin: { ...TYPOGRAPHY.h3 },
  manageLink: { color: COLORS.primary, fontWeight: '700', fontSize: 13 },
  accRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  accName: { fontSize: 14, fontWeight: '700', color: COLORS.textPrimary },
  accSub: { fontSize: 12, color: COLORS.textSecondary },
  accBal: { fontSize: 16, fontWeight: '800', color: COLORS.primary },
  shortcutRow: { flexDirection: 'row', gap: 10, marginBottom: SPACING.md, flexWrap: 'wrap' },
  shortcutBtn: {
    flex: 1,
    minWidth: 105,
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 12,
    alignItems: 'center',
    gap: 6,
  },
  shortcutText: { fontSize: 13, fontWeight: '700', color: COLORS.textPrimary, textAlign: 'center' },
  sectionTitle: { ...TYPOGRAPHY.h3, marginBottom: SPACING.sm },
  recentRow: {
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 14,
    marginBottom: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  recentDesc: { fontSize: 16, fontWeight: '700', color: COLORS.textPrimary },
  recentMeta: { fontSize: 13, color: COLORS.textSecondary, marginTop: 2 },
  recentAmt: { fontSize: 16, fontWeight: '800', color: COLORS.secondary },
  emptyBox: {
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    padding: SPACING.lg,
    alignItems: 'center',
  },
  emptyText: { color: COLORS.textMuted, fontSize: 15 },
});
