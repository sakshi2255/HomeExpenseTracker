import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigation } from '@react-navigation/native';
import { debtsApi } from '../../services/api.service';
import { extractApiErrorMessage } from '../../services/apiClient';
import { COLORS, SPACING, TYPOGRAPHY } from '../../theme/theme';
import { HeaderBar } from '../../components/navigation/HeaderBar';
import { AccessibleButton } from '../../components/common/StateComponents';
import { usePaymentSources } from '../../hooks/useMasterData';
import { DebtType, PaymentMethod } from '../../types/models';

export function AddDebtScreen({ debtType }: { debtType: DebtType }) {
  const navigation = useNavigation();
  const queryClient = useQueryClient();
  const sourcesQuery = usePaymentSources();

  const [counterpartyName, setCounterpartyName] = useState('');
  const [counterpartyContact, setCounterpartyContact] = useState('');
  const [amount, setAmount] = useState('');
  const [purpose, setPurpose] = useState('');
  const [debtDate, setDebtDate] = useState(new Date().toISOString().slice(0, 10));
  const [expectedDate, setExpectedDate] = useState('');
  const [interestRate, setInterestRate] = useState('');
  const [repaymentTerms, setRepaymentTerms] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('BANK_TRANSFER');
  const [paymentSourceId, setPaymentSourceId] = useState<string | null>(null);
  const [notes, setNotes] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const mutation = useMutation({
    mutationFn: () =>
      debtsApi.create({
        type: debtType,
        counterpartyName: counterpartyName.trim(),
        counterpartyContact: counterpartyContact.trim() || null,
        originalAmount: Number(amount),
        purpose: purpose.trim(),
        debtDate,
        expectedRepaymentDate: expectedDate.trim() || null,
        interestRate: interestRate ? Number(interestRate) : null,
        repaymentTerms: repaymentTerms.trim() || null,
        paymentMethod,
        paymentSourceId,
        notes: notes.trim() || null,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['debts'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      navigation.goBack();
    },
    onError: (err) => setErrorMsg(extractApiErrorMessage(err)),
  });

  const handleSave = () => {
    if (!counterpartyName.trim() || !purpose.trim() || !amount || Number(amount) <= 0) {
      setErrorMsg('Please enter name, purpose, and a positive amount');
      return;
    }
    setErrorMsg(null);
    mutation.mutate();
  };

  return (
    <View style={styles.screen}>
      <HeaderBar
        title={debtType === 'LENT' ? 'Add Money Lent' : 'Add Money Borrowed'}
        onBack={() => navigation.goBack()}
      />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text style={styles.label}>
          {debtType === 'LENT' ? 'Person Name (Receiver)' : 'Lender Name'}
        </Text>
        <TextInput style={styles.input} value={counterpartyName} onChangeText={setCounterpartyName} />

        <Text style={styles.label}>Amount (₹)</Text>
        <TextInput
          style={styles.input}
          value={amount}
          onChangeText={setAmount}
          keyboardType="decimal-pad"
          placeholder="0.00"
        />

        <Text style={styles.label}>Purpose</Text>
        <TextInput style={styles.input} value={purpose} onChangeText={setPurpose} />

        <Text style={styles.label}>Contact Info (Optional)</Text>
        <TextInput
          style={styles.input}
          value={counterpartyContact}
          onChangeText={setCounterpartyContact}
          placeholder="Phone number"
        />

        <Text style={styles.label}>Date (YYYY-MM-DD)</Text>
        <TextInput style={styles.input} value={debtDate} onChangeText={setDebtDate} />

        <Text style={styles.label}>Expected Repayment Date (YYYY-MM-DD, Optional)</Text>
        <TextInput
          style={styles.input}
          value={expectedDate}
          onChangeText={setExpectedDate}
          placeholder="2027-01-15"
        />

        {debtType === 'BORROWED' ? (
          <>
            <Text style={styles.label}>Interest Rate % (Optional)</Text>
            <TextInput
              style={styles.input}
              value={interestRate}
              onChangeText={setInterestRate}
              keyboardType="decimal-pad"
            />
            <Text style={styles.label}>Repayment Terms (Optional)</Text>
            <TextInput style={styles.input} value={repaymentTerms} onChangeText={setRepaymentTerms} />
          </>
        ) : null}

        <Text style={styles.label}>Payment Method</Text>
        <View style={styles.chipRow}>
          {(['CASH', 'UPI', 'BANK_TRANSFER'] as PaymentMethod[]).map((m) => (
            <TouchableOpacity
              key={m}
              style={[styles.chip, paymentMethod === m && styles.chipActive]}
              onPress={() => setPaymentMethod(m)}
            >
              <Text style={[styles.chipText, paymentMethod === m && { color: '#FFFFFF' }]}>{m}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {(sourcesQuery.data ?? []).length > 0 ? (
          <>
            <Text style={styles.label}>Payment Source (Optional)</Text>
            <View style={styles.chipRow}>
              {(sourcesQuery.data ?? []).map((src) => (
                <TouchableOpacity
                  key={src.id}
                  style={[styles.chip, paymentSourceId === src.id && styles.chipActive]}
                  onPress={() => setPaymentSourceId(paymentSourceId === src.id ? null : src.id)}
                >
                  <Text
                    style={[styles.chipText, paymentSourceId === src.id && { color: '#FFFFFF' }]}
                  >
                    {src.nickname}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </>
        ) : null}

        <Text style={styles.label}>Notes</Text>
        <TextInput style={styles.input} value={notes} onChangeText={setNotes} multiline />

        {errorMsg ? <Text style={styles.errorText}>{errorMsg}</Text> : null}

        <View style={{ marginTop: SPACING.lg }}>
          <AccessibleButton
            title="Save Debt Record"
            icon="check"
            loading={mutation.isPending}
            onPress={handleSave}
          />
        </View>
      </ScrollView>
    </View>
  );
}

export function AddMoneyLentScreen() {
  return <AddDebtScreen debtType="LENT" />;
}

export function AddMoneyBorrowedScreen() {
  return <AddDebtScreen debtType="BORROWED" />;
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.background },
  content: { padding: SPACING.md, paddingBottom: 40 },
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
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
  },
  chipActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  chipText: { fontWeight: '700', color: COLORS.textPrimary },
  errorText: { color: COLORS.error, fontWeight: '700', marginTop: 12 },
});
