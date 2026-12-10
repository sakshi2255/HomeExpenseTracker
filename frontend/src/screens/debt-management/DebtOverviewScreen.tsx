import React from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { debtsApi } from '../../services/api.service';
import { extractApiErrorMessage } from '../../services/apiClient';
import { COLORS, SPACING, TYPOGRAPHY } from '../../theme/theme';
import { formatINR, formatShortDate } from '../../utils/formatters';
import { useLanguage } from '../../context/LanguageContext';
import { HeaderBar } from '../../components/navigation/HeaderBar';
import {
  AssistedBanner,
  EmptyState,
  ErrorState,
  LoadingState,
} from '../../components/common/StateComponents';
import { SummaryMetricCard } from '../../components/cards/SummaryCards';
import { DebtRecord } from '../../types/models';
import { RootStackParamList } from '../../navigation/types';

type Nav = NativeStackNavigationProp<RootStackParamList>;

export function DebtOverviewScreen() {
  const { t } = useLanguage();
  const navigation = useNavigation<Nav>();

  const query = useQuery({
    queryKey: ['debts', 'ALL'],
    queryFn: () => debtsApi.list(),
  });

  const debts = query.data ?? [];
  const lentOutstanding = debts
    .filter((d) => d.type === 'LENT')
    .reduce((s, d) => s + d.outstandingAmount, 0);
  const borrowedOutstanding = debts
    .filter((d) => d.type === 'BORROWED')
    .reduce((s, d) => s + d.outstandingAmount, 0);

  return (
    <View style={styles.screen}>
      <HeaderBar title={t('debt')} subtitle="Money Lent & Borrowed" />
      <AssistedBanner />

      {query.isLoading ? (
        <LoadingState />
      ) : query.error ? (
        <ErrorState message={extractApiErrorMessage(query.error)} onRetry={query.refetch} />
      ) : (
        <ScrollView
          contentContainerStyle={styles.content}
          refreshControl={<RefreshControl refreshing={query.isRefetching} onRefresh={query.refetch} />}
        >
          <View style={styles.grid}>
            <SummaryMetricCard
              title={t('moneyLent')}
              value={formatINR(lentOutstanding)}
              subtitle="Receivable"
              icon="hand-coin"
              accentColor={COLORS.success}
              onPress={() => navigation.navigate('MoneyLent')}
            />
            <SummaryMetricCard
              title={t('moneyBorrowed')}
              value={formatINR(borrowedOutstanding)}
              subtitle="Payable"
              icon="bank-transfer-in"
              accentColor={COLORS.error}
              onPress={() => navigation.navigate('MoneyBorrowed')}
            />
          </View>

          <View style={styles.btnRow}>
            <TouchableOpacity
              style={[styles.actionBtn, { backgroundColor: COLORS.primary }]}
              onPress={() => navigation.navigate('AddMoneyLent')}
            >
              <MaterialCommunityIcons name="plus" size={20} color="#FFFFFF" />
              <Text style={styles.actionBtnText}>Add Money Lent</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.actionBtn, { backgroundColor: COLORS.secondary }]}
              onPress={() => navigation.navigate('AddMoneyBorrowed')}
            >
              <MaterialCommunityIcons name="plus" size={20} color="#FFFFFF" />
              <Text style={styles.actionBtnText}>Add Borrowed</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.subNavRow}>
            <TouchableOpacity style={styles.subTab} onPress={() => navigation.navigate('MoneyLent')}>
              <Text style={styles.subTabText}>View Money Lent</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.subTab}
              onPress={() => navigation.navigate('MoneyBorrowed')}
            >
              <Text style={styles.subTabText}>View Money Borrowed</Text>
            </TouchableOpacity>
          </View>

          <Text style={styles.sectionTitle}>Active & Recent Debts</Text>
          {debts.length === 0 ? (
            <EmptyState title="No debt records" subtitle="Track money lent or borrowed separately from expenses." />
          ) : (
            debts.map((item) => (
              <DebtItemCard
                key={item.id}
                debt={item}
                onPress={() => navigation.navigate('RepaymentHistory', { debtId: item.id })}
                onRepay={() => navigation.navigate('RepaymentEntry', { debtId: item.id })}
              />
            ))
          )}
        </ScrollView>
      )}
    </View>
  );
}

export function DebtItemCard({
  debt,
  onPress,
  onRepay,
}: {
  debt: DebtRecord;
  onPress: () => void;
  onRepay: () => void;
}) {
  const isOverdue = debt.effectiveStatus === 'OVERDUE';
  const isCompleted = debt.effectiveStatus === 'COMPLETED';
  const badgeColor = isCompleted
    ? COLORS.success
    : isOverdue
      ? COLORS.error
      : COLORS.warning;

  return (
    <TouchableOpacity style={styles.debtCard} onPress={onPress}>
      <View style={styles.debtTop}>
        <View style={{ flex: 1 }}>
          <Text style={styles.debtName}>{debt.counterpartyName}</Text>
          <Text style={styles.debtPurpose}>
            {debt.type} • {debt.purpose}
          </Text>
          <Text style={styles.debtDate}>
            Date: {formatShortDate(debt.debtDate)}
            {debt.expectedRepaymentDate ? ` • Due: ${formatShortDate(debt.expectedRepaymentDate)}` : ''}
          </Text>
        </View>
        <View style={{ alignItems: 'flex-end' }}>
          <Text style={styles.debtOut}>{formatINR(debt.outstandingAmount)}</Text>
          <Text style={styles.debtOrig}>of {formatINR(debt.originalAmount)}</Text>
          <View style={[styles.badge, { backgroundColor: `${badgeColor}20` }]}>
            <Text style={[styles.badgeText, { color: badgeColor }]}>{debt.effectiveStatus}</Text>
          </View>
        </View>
      </View>

      {!isCompleted ? (
        <TouchableOpacity style={styles.repayBtn} onPress={onRepay}>
          <MaterialCommunityIcons name="cash-check" size={18} color={COLORS.primary} />
          <Text style={styles.repayText}>Record Repayment</Text>
        </TouchableOpacity>
      ) : null}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.background },
  content: { padding: SPACING.md, paddingBottom: 32 },
  grid: { flexDirection: 'row', gap: 10, marginBottom: SPACING.md },
  btnRow: { flexDirection: 'row', gap: 10, marginBottom: 10 },
  actionBtn: {
    flex: 1,
    minHeight: 50,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  actionBtnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 15 },
  subNavRow: { flexDirection: 'row', gap: 10, marginBottom: SPACING.md },
  subTab: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
  },
  subTabText: { fontWeight: '700', color: COLORS.primary, fontSize: 13 },
  sectionTitle: { ...TYPOGRAPHY.h3, marginBottom: SPACING.sm },
  debtCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 10,
  },
  debtTop: { flexDirection: 'row', gap: 10 },
  debtName: { ...TYPOGRAPHY.h3 },
  debtPurpose: { fontSize: 13, color: COLORS.textSecondary, marginTop: 2 },
  debtDate: { fontSize: 12, color: COLORS.textMuted, marginTop: 4 },
  debtOut: { fontSize: 18, fontWeight: '800', color: COLORS.secondary },
  debtOrig: { fontSize: 12, color: COLORS.textMuted },
  badge: { marginTop: 6, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 10 },
  badgeText: { fontSize: 11, fontWeight: '800' },
  repayBtn: {
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: COLORS.surfaceVariant,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  repayText: { color: COLORS.primary, fontWeight: '700', fontSize: 15 },
});
