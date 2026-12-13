import React from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { debtsApi } from '../../services/api.service';
import { extractApiErrorMessage } from '../../services/apiClient';
import { COLORS, SPACING, TYPOGRAPHY } from '../../theme/theme';
import { formatINR, formatShortDate } from '../../utils/formatters';
import { HeaderBar } from '../../components/navigation/HeaderBar';
import {
  AccessibleButton,
  EmptyState,
  ErrorState,
  LoadingState,
} from '../../components/common/StateComponents';
import { RootStackParamList } from '../../navigation/types';

type Props = NativeStackScreenProps<RootStackParamList, 'RepaymentHistory'>;

export function RepaymentHistoryScreen({ route, navigation }: Props) {
  const { debtId } = route.params;

  const query = useQuery({
    queryKey: ['debt', debtId],
    queryFn: () => debtsApi.getById(debtId),
  });

  const debt = query.data;

  return (
    <View style={{ flex: 1, backgroundColor: COLORS.background }}>
      <HeaderBar title="Repayment History" onBack={() => navigation.goBack()} />
      {query.isLoading ? (
        <LoadingState />
      ) : query.error || !debt ? (
        <ErrorState message={extractApiErrorMessage(query.error)} onRetry={query.refetch} />
      ) : (
        <FlatList
          data={debt.repayments ?? []}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={{ padding: SPACING.md }}
          ListHeaderComponent={
            <View style={styles.headerCard}>
              <Text style={styles.name}>{debt.counterpartyName}</Text>
              <Text style={styles.meta}>
                {debt.type} • {debt.purpose}
              </Text>
              <Text style={styles.amounts}>
                Original: {formatINR(debt.originalAmount)} | Outstanding:{' '}
                {formatINR(debt.outstandingAmount)}
              </Text>
              <Text style={styles.status}>Status: {debt.effectiveStatus}</Text>
              {debt.effectiveStatus !== 'COMPLETED' ? (
                <View style={{ marginTop: 12 }}>
                  <AccessibleButton
                    title="Record New Repayment"
                    icon="cash-plus"
                    onPress={() => navigation.navigate('RepaymentEntry', { debtId: debt.id })}
                  />
                </View>
              ) : null}
            </View>
          }
          ListEmptyComponent={
            <EmptyState title="No repayments recorded yet" subtitle="Partial or full repayments will appear here." />
          }
          renderItem={({ item }) => (
            <View style={styles.repayRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.repayAmt}>{formatINR(item.totalAmount)}</Text>
                <Text style={styles.repaySub}>
                  Principal: {formatINR(item.principalAmount)} | Interest:{' '}
                  {formatINR(item.interestAmount)}
                </Text>
                <Text style={styles.repayDate}>
                  {formatShortDate(item.repaymentDate)} • {item.paymentMethod}
                </Text>
              </View>
            </View>
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  headerCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: SPACING.md,
  },
  name: { ...TYPOGRAPHY.h2 },
  meta: { color: COLORS.textSecondary, marginTop: 2 },
  amounts: { fontSize: 15, fontWeight: '700', color: COLORS.secondary, marginTop: 8 },
  status: { fontSize: 13, fontWeight: '700', color: COLORS.primary, marginTop: 4 },
  repayRow: {
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 8,
  },
  repayAmt: { fontSize: 18, fontWeight: '800', color: COLORS.success },
  repaySub: { fontSize: 13, color: COLORS.textPrimary, marginTop: 2 },
  repayDate: { fontSize: 12, color: COLORS.textMuted, marginTop: 2 },
});
