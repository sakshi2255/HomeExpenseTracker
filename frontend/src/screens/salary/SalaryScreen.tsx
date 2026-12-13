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
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { salariesApi } from '../../services/api.service';
import { extractApiErrorMessage } from '../../services/apiClient';
import { usePaymentSources } from '../../hooks/useMasterData';
import { useAuth } from '../../context/AuthContext';
import { COLORS, SPACING, TYPOGRAPHY } from '../../theme/theme';
import { formatINR, formatShortDate } from '../../utils/formatters';
import { HeaderBar } from '../../components/navigation/HeaderBar';
import {
  AccessibleButton,
  AssistedBanner,
  EmptyState,
  ErrorState,
  LoadingState,
} from '../../components/common/StateComponents';
import { ConfirmModal } from '../../components/modals/ConfirmModal';
import { SalaryCreditRecord, SalaryRecord } from '../../types/models';
import { RootStackParamList } from '../../navigation/types';

type Props = NativeStackScreenProps<RootStackParamList, 'SalaryList'>;

export function SalaryScreen({ navigation }: Props) {
  const { user, accountOwner } = useAuth();
  const queryClient = useQueryClient();
  const [confirmCreditSalary, setConfirmCreditSalary] = useState<SalaryRecord | null>(null);
  const [toDeleteSalary, setToDeleteSalary] = useState<SalaryRecord | null>(null);
  const [toDeleteCredit, setToDeleteCredit] = useState<SalaryCreditRecord | null>(null);
  const [bannerMsg, setBannerMsg] = useState<string | null>(null);

  const salariesQuery = useQuery({
    queryKey: ['salaries', accountOwner?.id ?? user?.id],
    queryFn: salariesApi.list,
  });

  const sourcesQuery = usePaymentSources();
  const hasAccounts = (sourcesQuery.data ?? []).some((s) => s.type !== 'CASH');

  const creditMutation = useMutation({
    mutationFn: (salary: SalaryRecord) => salariesApi.credit(salary.id, {}),
    onSuccess: (res, salary) => {
      queryClient.invalidateQueries({ queryKey: ['salaries'] });
      queryClient.invalidateQueries({ queryKey: ['payment-sources'] });
      queryClient.invalidateQueries({ queryKey: ['passbook'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      setConfirmCreditSalary(null);
      setBannerMsg(
        `Credited ${formatINR(salary.amount)} to ${res.paymentSource.nickname}. New Balance: ${formatINR(res.paymentSource.currentBalance)}`,
      );
    },
    onError: (err) => {
      setConfirmCreditSalary(null);
      Alert.alert('Could Not Credit Salary', extractApiErrorMessage(err));
    },
  });

  const deleteSalaryMut = useMutation({
    mutationFn: (id: number) => salariesApi.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['salaries'] });
      setToDeleteSalary(null);
    },
    onError: (err) => {
      setToDeleteSalary(null);
      Alert.alert('Delete Failed', extractApiErrorMessage(err));
    },
  });

  const deleteCreditMut = useMutation({
    mutationFn: (creditId: number) => salariesApi.deleteCredit(creditId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['salaries'] });
      queryClient.invalidateQueries({ queryKey: ['payment-sources'] });
      queryClient.invalidateQueries({ queryKey: ['passbook'] });
      setToDeleteCredit(null);
    },
    onError: (err) => {
      setToDeleteCredit(null);
      Alert.alert('Error', extractApiErrorMessage(err));
    },
  });

  const salaries = salariesQuery.data?.salaries ?? [];
  const credits = salariesQuery.data?.credits ?? [];

  return (
    <View style={styles.screen}>
      <HeaderBar
        title="My Salary & Credits"
        subtitle={`${accountOwner?.displayName ?? user?.displayName} • Credited directly to UPI/Bank balance`}
        onBack={() => navigation.goBack()}
      />
      <AssistedBanner />

      <View style={styles.topBar}>
        <AccessibleButton
          title="Add Salary Setup"
          icon="cash-plus"
          onPress={() => navigation.navigate('AddEditSalary', {})}
        />
        {!hasAccounts ? (
          <AccessibleButton
            title="No UPI/Bank Account Yet? Add Account First"
            variant="secondary"
            icon="bank-plus"
            onPress={() => navigation.navigate('AddPaymentSource', {})}
          />
        ) : null}
      </View>

      {bannerMsg ? (
        <View style={styles.successBanner}>
          <MaterialCommunityIcons name="check-circle" size={20} color={COLORS.success} />
          <Text style={styles.successText}>{bannerMsg}</Text>
        </View>
      ) : null}

      {salariesQuery.isLoading ? (
        <LoadingState />
      ) : salariesQuery.error ? (
        <ErrorState
          message={extractApiErrorMessage(salariesQuery.error)}
          onRetry={salariesQuery.refetch}
        />
      ) : (
        <ScrollView
          contentContainerStyle={styles.content}
          refreshControl={
            <RefreshControl
              refreshing={salariesQuery.isRefetching}
              onRefresh={salariesQuery.refetch}
            />
          }
        >
          <Text style={styles.sectionTitle}>Configured Salary Accounts</Text>
          {salaries.length === 0 ? (
            <EmptyState
              title="No salary configured yet"
              subtitle="Add your salary amount and link a UPI / Bank account so one tap adds salary to your account balance."
              actionLabel="Add Salary"
              onAction={() => navigation.navigate('AddEditSalary', {})}
            />
          ) : (
            salaries.map((sal) => (
              <View key={sal.id} style={styles.salaryCard}>
                <View style={styles.salaryTop}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.salTitle}>{sal.title}</Text>
                    <Text style={styles.salAmt}>{formatINR(sal.amount)}</Text>
                  </View>
                  <View style={styles.iconActions}>
                    <TouchableOpacity
                      style={styles.iconBtn}
                      onPress={() => navigation.navigate('AddEditSalary', { salary: sal })}
                      accessibilityLabel="Edit salary"
                    >
                      <MaterialCommunityIcons name="pencil" size={20} color={COLORS.primary} />
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.iconBtn}
                      onPress={() => setToDeleteSalary(sal)}
                      accessibilityLabel="Delete salary"
                    >
                      <MaterialCommunityIcons name="delete-outline" size={20} color={COLORS.error} />
                    </TouchableOpacity>
                  </View>
                </View>

                <View style={styles.accountStrip}>
                  <MaterialCommunityIcons name="bank" size={18} color={COLORS.secondary} />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.accName}>
                      {sal.paymentSource.nickname} ({sal.paymentSource.type})
                    </Text>
                    <Text style={styles.accBal}>
                      Current Balance: {formatINR(sal.paymentSource.currentBalance)}
                    </Text>
                  </View>
                </View>

                {sal.lastCreditedAt ? (
                  <Text style={styles.lastCredited}>
                    Last credited on {formatShortDate(sal.lastCreditedAt)}
                  </Text>
                ) : null}

                <View style={{ marginTop: 12 }}>
                  <AccessibleButton
                    title={`Salary Credited (+${formatINR(sal.amount)})`}
                    icon="cash-check"
                    loading={creditMutation.isPending && confirmCreditSalary?.id === sal.id}
                    onPress={() => setConfirmCreditSalary(sal)}
                  />
                </View>
              </View>
            ))
          )}

          <Text style={[styles.sectionTitle, { marginTop: SPACING.lg }]}>
            Salary Credit History
          </Text>
          {credits.length === 0 ? (
            <View style={styles.emptyBox}>
              <Text style={{ color: COLORS.textSecondary }}>
                Tap &quot;Salary Credited&quot; whenever salary arrives to update your account
                balance.
              </Text>
            </View>
          ) : (
            credits.map((c) => (
              <View key={c.id} style={styles.creditRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.creditTitle}>{c.title}</Text>
                  <Text style={styles.creditMeta}>
                    {formatShortDate(c.creditedDate)} • Credited to {c.paymentSource.nickname}
                  </Text>
                </View>
                <Text style={styles.creditAmt}>+{formatINR(c.amount)}</Text>
                <TouchableOpacity
                  onPress={() => setToDeleteCredit(c)}
                  style={{ paddingLeft: 10 }}
                  accessibilityLabel="Delete salary credit entry"
                >
                  <MaterialCommunityIcons name="trash-can-outline" size={20} color={COLORS.error} />
                </TouchableOpacity>
              </View>
            ))
          )}
        </ScrollView>
      )}

      <ConfirmModal
        visible={Boolean(confirmCreditSalary)}
        title="Confirm Salary Credited"
        message={
          confirmCreditSalary
            ? `Add ${formatINR(confirmCreditSalary.amount)} to ${confirmCreditSalary.paymentSource.nickname}? (Current Balance: ${formatINR(confirmCreditSalary.paymentSource.currentBalance)})`
            : ''
        }
        confirmLabel="Credit Now"
        onCancel={() => setConfirmCreditSalary(null)}
        onConfirm={() => confirmCreditSalary && creditMutation.mutate(confirmCreditSalary)}
      />

      <ConfirmModal
        visible={Boolean(toDeleteSalary)}
        title="Delete Salary Setup"
        message={`Delete "${toDeleteSalary?.title}"? Existing credited balance will remain unchanged.`}
        confirmLabel="Delete"
        isDanger
        onCancel={() => setToDeleteSalary(null)}
        onConfirm={() => toDeleteSalary && deleteSalaryMut.mutate(toDeleteSalary.id)}
      />

      <ConfirmModal
        visible={Boolean(toDeleteCredit)}
        title="Reverse Salary Credit"
        message={`Remove ${formatINR(toDeleteCredit?.amount)} credit from ${toDeleteCredit?.paymentSource.nickname} and subtract it from the account balance?`}
        confirmLabel="Reverse & Delete"
        isDanger
        onCancel={() => setToDeleteCredit(null)}
        onConfirm={() => toDeleteCredit && deleteCreditMut.mutate(toDeleteCredit.id)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.background },
  topBar: { padding: SPACING.md, paddingBottom: 4, gap: 10 },
  successBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.successLight,
    marginHorizontal: SPACING.md,
    marginTop: 8,
    padding: 12,
    borderRadius: 10,
  },
  successText: { flex: 1, color: COLORS.secondary, fontWeight: '700', fontSize: 13 },
  content: { padding: SPACING.md, paddingBottom: 40 },
  sectionTitle: { ...TYPOGRAPHY.h3, marginBottom: 10 },
  salaryCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    padding: SPACING.md,
    marginBottom: 12,
  },
  salaryTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  salTitle: { ...TYPOGRAPHY.h3 },
  salAmt: { fontSize: 26, fontWeight: '800', color: COLORS.success, marginTop: 4 },
  iconActions: { flexDirection: 'row', gap: 6 },
  iconBtn: {
    padding: 8,
    borderRadius: 8,
    backgroundColor: COLORS.surfaceVariant,
  },
  accountStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: COLORS.background,
    padding: 10,
    borderRadius: 10,
    marginTop: 10,
  },
  accName: { fontSize: 14, fontWeight: '700', color: COLORS.textPrimary },
  accBal: { fontSize: 13, fontWeight: '700', color: COLORS.primary, marginTop: 2 },
  lastCredited: { fontSize: 12, color: COLORS.textSecondary, marginTop: 8 },
  emptyBox: {
    backgroundColor: COLORS.surface,
    padding: SPACING.md,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  creditRow: {
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 12,
    marginBottom: 8,
    flexDirection: 'row',
    alignItems: 'center',
  },
  creditTitle: { fontSize: 15, fontWeight: '700', color: COLORS.textPrimary },
  creditMeta: { fontSize: 12, color: COLORS.textSecondary, marginTop: 2 },
  creditAmt: { fontSize: 16, fontWeight: '800', color: COLORS.success },
});
