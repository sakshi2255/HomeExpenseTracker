import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { expensesApi } from '../../services/api.service';
import { extractApiErrorMessage } from '../../services/apiClient';
import { COLORS, SPACING, TYPOGRAPHY } from '../../theme/theme';
import { formatDateTime, formatINR, formatShortDate } from '../../utils/formatters';
import { HeaderBar } from '../../components/navigation/HeaderBar';
import {
  AccessibleButton,
  ErrorState,
  LoadingState,
} from '../../components/common/StateComponents';
import { ConfirmModal } from '../../components/modals/ConfirmModal';
import { RootStackParamList } from '../../navigation/types';

type Props = NativeStackScreenProps<RootStackParamList, 'HomeExpenseDetail'>;

export function HomeExpenseDetailScreen({ route, navigation }: Props) {
  const { id } = route.params;
  const queryClient = useQueryClient();
  const [confirmDelete, setConfirmDelete] = useState(false);

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['home-expense', id],
    queryFn: () => expensesApi.getHomeById(id),
  });

  const deleteMutation = useMutation({
    mutationFn: () => expensesApi.deleteHome(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['home-expenses'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['cash'] });
      navigation.goBack();
    },
  });

  return (
    <View style={styles.screen}>
      <HeaderBar title="Expense Details" onBack={() => navigation.goBack()} />
      {isLoading ? (
        <LoadingState />
      ) : error || !data ? (
        <ErrorState message={extractApiErrorMessage(error)} onRetry={refetch} />
      ) : (
        <ScrollView contentContainerStyle={styles.content}>
          <View style={styles.amountCard}>
            <Text style={styles.amount}>{formatINR(data.amount)}</Text>
            <Text style={styles.desc}>{data.description}</Text>
          </View>

          <View style={styles.detailCard}>
            <DetailRow label="Category" value={data.categoryName} />
            {data.subcategoryName ? (
              <DetailRow label="Subcategory" value={data.subcategoryName} />
            ) : null}
            <DetailRow label="Date" value={formatShortDate(data.expenseDate)} />
            <DetailRow label="Payment Method" value={data.paymentMethod} />
            <DetailRow label="Payment Source" value={data.paymentSourceName ?? 'Not specified'} />
            <DetailRow label="Account Owner" value={data.accountOwnerName} />
            <DetailRow label="Added By (Operator)" value={data.actualOperatorName} />
            <DetailRow label="Entry Mode" value={data.entryMode} />
            <DetailRow label="Recorded At" value={formatDateTime(data.createdAt)} />
            {data.customFields
              ? Object.entries(data.customFields).map(([k, v]) => (
                  <DetailRow key={k} label={k} value={String(v)} />
                ))
              : null}
            {data.notes ? <DetailRow label="Notes" value={data.notes} /> : null}
          </View>

          <View style={styles.btnGroup}>
            <AccessibleButton
              title="Edit Expense"
              icon="pencil"
              onPress={() => navigation.navigate('AddHomeExpense', { expense: data })}
            />
            <AccessibleButton
              title="Delete Expense"
              variant="danger"
              icon="delete"
              loading={deleteMutation.isPending}
              onPress={() => setConfirmDelete(true)}
            />
          </View>
        </ScrollView>
      )}

      <ConfirmModal
        visible={confirmDelete}
        title="Delete Home Expense"
        message="Are you sure you want to delete this expense? It will be soft-deleted and logged in the audit history."
        confirmLabel="Delete"
        isDanger
        onCancel={() => setConfirmDelete(false)}
        onConfirm={() => {
          setConfirmDelete(false);
          deleteMutation.mutate();
        }}
      />
    </View>
  );
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.row}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={styles.rowValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.background },
  content: { padding: SPACING.md, paddingBottom: 40 },
  amountCard: {
    backgroundColor: COLORS.primary,
    borderRadius: 16,
    padding: SPACING.lg,
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  amount: { fontSize: 32, fontWeight: '800', color: '#FFFFFF' },
  desc: { fontSize: 18, fontWeight: '600', color: '#CCFBF1', marginTop: 6, textAlign: 'center' },
  detailCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: SPACING.lg,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.surfaceVariant,
    gap: 12,
  },
  rowLabel: { ...TYPOGRAPHY.body, color: COLORS.textSecondary },
  rowValue: { ...TYPOGRAPHY.body, fontWeight: '700', textAlign: 'right', flexShrink: 1 },
  btnGroup: { gap: 12 },
});
