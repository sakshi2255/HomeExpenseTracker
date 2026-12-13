import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { salariesApi } from '../../services/api.service';
import { extractApiErrorMessage } from '../../services/apiClient';
import { usePaymentSources } from '../../hooks/useMasterData';
import { COLORS, SPACING, TYPOGRAPHY } from '../../theme/theme';
import { HeaderBar } from '../../components/navigation/HeaderBar';
import { AccessibleButton } from '../../components/common/StateComponents';
import { DropdownOption, DropdownPicker } from '../../components/common/DropdownPicker';
import { QuickPaymentSourceModal } from '../../components/modals/QuickPaymentSourceModal';
import { RootStackParamList } from '../../navigation/types';

type Props = NativeStackScreenProps<RootStackParamList, 'AddEditSalary'>;

export function AddEditSalaryScreen({ route, navigation }: Props) {
  const existing = route.params?.salary;
  const queryClient = useQueryClient();
  const sourcesQuery = usePaymentSources();

  const [title, setTitle] = useState(existing?.title ?? 'Monthly Salary');
  const [amount, setAmount] = useState(existing ? String(existing.amount) : '');
  const [paymentSourceId, setPaymentSourceId] = useState<number | null>(
    existing?.paymentSourceId ?? null,
  );
  const [creditDay, setCreditDay] = useState(existing?.creditDay ? String(existing.creditDay) : '');
  const [notes, setNotes] = useState(existing?.notes ?? '');
  const [showAddSourceModal, setShowAddSourceModal] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const nonCashSources = (sourcesQuery.data ?? []).filter((s) => s.type !== 'CASH');
  const sourceOptions: DropdownOption[] = nonCashSources.map((src) => ({
    value: String(src.id),
    label: `${src.nickname}${src.lastFourDigits ? ` ••${src.lastFourDigits}` : ''}`,
    subtitle: `${src.type} • ${src.provider} • Bal: ₹${Number(src.currentBalance ?? 0).toFixed(0)}`,
    icon: src.type === 'UPI' ? 'qrcode' : 'bank',
    color: COLORS.secondary,
  }));

  const mutation = useMutation({
    mutationFn: () => {
      const payload = {
        title: title.trim() || 'Monthly Salary',
        amount: Number(amount),
        paymentSourceId: paymentSourceId!,
        creditDay: creditDay.trim() ? Number(creditDay.trim()) : null,
        notes: notes.trim() || null,
      };
      if (existing) {
        return salariesApi.update(existing.id, payload);
      }
      return salariesApi.create(payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['salaries'] });
      navigation.goBack();
    },
    onError: (err) => setErrorMsg(extractApiErrorMessage(err)),
  });

  const handleSave = () => {
    if (!amount.trim() || Number.isNaN(Number(amount)) || Number(amount) <= 0) {
      setErrorMsg('Please enter a valid positive salary amount');
      return;
    }
    if (!paymentSourceId) {
      setErrorMsg('Please select a UPI / Bank account (or add one below)');
      return;
    }
    if (creditDay.trim() && (Number(creditDay) < 1 || Number(creditDay) > 31)) {
      setErrorMsg('Credit day must be between 1 and 31');
      return;
    }
    setErrorMsg(null);
    mutation.mutate();
  };

  return (
    <View style={styles.screen}>
      <HeaderBar
        title={existing ? 'Edit Salary Setup' : 'Add Salary Setup'}
        onBack={() => navigation.goBack()}
      />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text style={styles.label}>Salary Label / Source Name *</Text>
        <TextInput
          style={styles.input}
          value={title}
          onChangeText={setTitle}
          placeholder="e.g. Monthly Salary / Business Income"
        />

        <Text style={styles.label}>Salary Amount (₹) *</Text>
        <TextInput
          style={styles.amountInput}
          value={amount}
          onChangeText={setAmount}
          keyboardType="decimal-pad"
          placeholder="0.00"
        />

        <DropdownPicker
          label="Credited To UPI / Bank Account *"
          placeholder={
            nonCashSources.length > 0
              ? 'Select salaried UPI / Bank account...'
              : 'No UPI / Bank account added yet'
          }
          options={sourceOptions}
          selectedValue={paymentSourceId ? String(paymentSourceId) : null}
          onSelect={(val) => setPaymentSourceId(val ? Number(val) : null)}
          addNewLabel="+ Add New UPI / Bank Account"
          onAddNew={() => setShowAddSourceModal(true)}
        />

        {nonCashSources.length === 0 ? (
          <View style={styles.redirectBox}>
            <Text style={styles.redirectText}>
              You haven&apos;t added any UPI or Bank account yet. Add one right now or open Payment
              Sources to configure your salaried account.
            </Text>
            <AccessibleButton
              title="Go to Add UPI / Bank Account"
              variant="secondary"
              icon="bank-plus"
              onPress={() => navigation.navigate('AddPaymentSource', {})}
            />
          </View>
        ) : null}

        <Text style={styles.label}>Usual Payday of Month (Optional, 1–31)</Text>
        <TextInput
          style={styles.input}
          value={creditDay}
          onChangeText={setCreditDay}
          keyboardType="number-pad"
          maxLength={2}
          placeholder="e.g. 1 or 5"
        />

        <Text style={styles.label}>Notes (Optional)</Text>
        <TextInput
          style={[styles.input, { minHeight: 80, textAlignVertical: 'top', paddingTop: 10 }]}
          value={notes}
          onChangeText={setNotes}
          multiline
          placeholder="Company name, remarks..."
        />

        {errorMsg ? <Text style={styles.errorText}>{errorMsg}</Text> : null}

        <View style={{ marginTop: SPACING.lg }}>
          <AccessibleButton
            title={existing ? 'Update Salary' : 'Save Salary'}
            icon="check-circle"
            loading={mutation.isPending}
            onPress={handleSave}
          />
        </View>
      </ScrollView>

      <QuickPaymentSourceModal
        visible={showAddSourceModal}
        onClose={() => setShowAddSourceModal(false)}
        onCreated={(created) => {
          setPaymentSourceId(created.id);
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.background },
  content: { padding: SPACING.md, paddingBottom: 44 },
  label: { ...TYPOGRAPHY.bodyLarge, fontWeight: '700', marginTop: SPACING.md, marginBottom: 6 },
  amountInput: {
    backgroundColor: COLORS.surface,
    borderWidth: 2,
    borderColor: COLORS.success,
    borderRadius: 12,
    padding: 16,
    fontSize: 28,
    fontWeight: '800',
    color: COLORS.secondary,
  },
  input: {
    backgroundColor: COLORS.surface,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    minHeight: 50,
    fontSize: 16,
  },
  redirectBox: {
    backgroundColor: COLORS.warningLight,
    borderRadius: 12,
    padding: 12,
    marginTop: 10,
    gap: 10,
  },
  redirectText: { fontSize: 13, fontWeight: '600', color: COLORS.secondary },
  errorText: { color: COLORS.error, fontWeight: '700', marginTop: 12 },
});
