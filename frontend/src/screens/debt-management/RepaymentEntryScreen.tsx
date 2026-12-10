import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { debtsApi } from '../../services/api.service';
import { extractApiErrorMessage } from '../../services/apiClient';
import { COLORS, SPACING, TYPOGRAPHY } from '../../theme/theme';
import { formatINR } from '../../utils/formatters';
import { HeaderBar } from '../../components/navigation/HeaderBar';
import {
  AccessibleButton,
  ErrorState,
  LoadingState,
} from '../../components/common/StateComponents';
import { PaymentMethod } from '../../types/models';
import { RootStackParamList } from '../../navigation/types';

type Props = NativeStackScreenProps<RootStackParamList, 'RepaymentEntry'>;

export function RepaymentEntryScreen({ route, navigation }: Props) {
  const { debtId } = route.params;
  const queryClient = useQueryClient();

  const debtQuery = useQuery({
    queryKey: ['debt', debtId],
    queryFn: () => debtsApi.getById(debtId),
  });

  const [principalAmount, setPrincipalAmount] = useState('');
  const [interestAmount, setInterestAmount] = useState('0');
  const [repaymentDate, setRepaymentDate] = useState(new Date().toISOString().slice(0, 10));
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('UPI');
  const [notes, setNotes] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const mutation = useMutation({
    mutationFn: () =>
      debtsApi.addRepayment(debtId, {
        principalAmount: Number(principalAmount),
        interestAmount: Number(interestAmount || 0),
        repaymentDate,
        paymentMethod,
        notes: notes.trim() || null,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['debts'] });
      queryClient.invalidateQueries({ queryKey: ['debt', debtId] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      navigation.goBack();
    },
    onError: (err) => setErrorMsg(extractApiErrorMessage(err)),
  });

  const debt = debtQuery.data;

  return (
    <View style={styles.screen}>
      <HeaderBar title="Record Repayment" onBack={() => navigation.goBack()} />
      {debtQuery.isLoading ? (
        <LoadingState />
      ) : debtQuery.error || !debt ? (
        <ErrorState message={extractApiErrorMessage(debtQuery.error)} onRetry={debtQuery.refetch} />
      ) : (
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <View style={styles.summaryBox}>
            <Text style={styles.summaryTitle}>{debt.counterpartyName}</Text>
            <Text style={styles.summaryOut}>
              Outstanding: {formatINR(debt.outstandingAmount)}
            </Text>
            <Text style={styles.summaryOrig}>Original: {formatINR(debt.originalAmount)}</Text>
            <TouchableOpacity
              style={styles.fullBtn}
              onPress={() => setPrincipalAmount(String(debt.outstandingAmount))}
            >
              <Text style={styles.fullBtnText}>Fill Full Outstanding Amount</Text>
            </TouchableOpacity>
          </View>

          <Text style={styles.label}>Principal Repayment (₹)</Text>
          <TextInput
            style={styles.input}
            value={principalAmount}
            onChangeText={setPrincipalAmount}
            keyboardType="decimal-pad"
            placeholder="0.00"
          />

          <Text style={styles.label}>Interest Amount (₹, Optional)</Text>
          <TextInput
            style={styles.input}
            value={interestAmount}
            onChangeText={setInterestAmount}
            keyboardType="decimal-pad"
          />

          <Text style={styles.label}>Repayment Date (YYYY-MM-DD)</Text>
          <TextInput style={styles.input} value={repaymentDate} onChangeText={setRepaymentDate} />

          <Text style={styles.label}>Payment Method</Text>
          <View style={styles.chipRow}>
            {(['CASH', 'UPI', 'BANK_TRANSFER'] as PaymentMethod[]).map((m) => (
              <TouchableOpacity
                key={m}
                style={[styles.chip, paymentMethod === m && styles.chipActive]}
                onPress={() => setPaymentMethod(m)}
              >
                <Text style={[styles.chipText, paymentMethod === m && { color: '#FFFFFF' }]}>
                  {m}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <Text style={styles.label}>Notes</Text>
          <TextInput style={styles.input} value={notes} onChangeText={setNotes} />

          {errorMsg ? <Text style={styles.errorText}>{errorMsg}</Text> : null}

          <View style={{ marginTop: SPACING.lg }}>
            <AccessibleButton
              title="Save Repayment"
              icon="check-circle"
              loading={mutation.isPending}
              onPress={() => {
                if (!principalAmount || Number(principalAmount) <= 0) {
                  setErrorMsg('Enter a positive principal repayment amount');
                  return;
                }
                setErrorMsg(null);
                mutation.mutate();
              }}
            />
          </View>
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.background },
  content: { padding: SPACING.md, paddingBottom: 40 },
  summaryBox: {
    backgroundColor: COLORS.secondary,
    borderRadius: 14,
    padding: SPACING.md,
    marginBottom: SPACING.md,
  },
  summaryTitle: { fontSize: 18, fontWeight: '700', color: '#FFFFFF' },
  summaryOut: { fontSize: 22, fontWeight: '800', color: '#5EEAD4', marginTop: 4 },
  summaryOrig: { fontSize: 13, color: '#CBD5E1', marginTop: 2 },
  fullBtn: {
    marginTop: 10,
    backgroundColor: COLORS.primary,
    padding: 10,
    borderRadius: 8,
    alignItems: 'center',
  },
  fullBtnText: { color: '#FFFFFF', fontWeight: '700' },
  label: { ...TYPOGRAPHY.bodyLarge, fontWeight: '700', marginTop: SPACING.md, marginBottom: 6 },
  input: {
    backgroundColor: COLORS.surface,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    minHeight: 50,
    fontSize: 16,
  },
  chipRow: { flexDirection: 'row', gap: 8 },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
  },
  chipActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  chipText: { fontWeight: '700' },
  errorText: { color: COLORS.error, fontWeight: '700', marginTop: 12 },
});
