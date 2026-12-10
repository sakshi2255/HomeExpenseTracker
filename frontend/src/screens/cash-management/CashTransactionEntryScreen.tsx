import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { cashApi } from '../../services/api.service';
import { extractApiErrorMessage } from '../../services/apiClient';
import { COLORS, SPACING, TYPOGRAPHY } from '../../theme/theme';
import { HeaderBar } from '../../components/navigation/HeaderBar';
import { AccessibleButton } from '../../components/common/StateComponents';
import { usePaymentSources } from '../../hooks/useMasterData';
import { RootStackParamList } from '../../navigation/types';

type Props = NativeStackScreenProps<RootStackParamList, 'CashTransactionEntry'>;

type EntryKind = 'ADDITION' | 'WITHDRAWAL' | 'OPENING' | 'ADJUSTMENT' | 'BANK_TO_CASH';

export function CashTransactionEntryScreen({ route, navigation }: Props) {
  const walletId = route.params?.walletId;
  const queryClient = useQueryClient();
  const sourcesQuery = usePaymentSources();

  const [kind, setKind] = useState<EntryKind>('ADDITION');
  const [direction, setDirection] = useState<'IN' | 'OUT'>('IN');
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [fromSourceId, setFromSourceId] = useState<number | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const mutation = useMutation({
    mutationFn: async () => {
      if (kind === 'BANK_TO_CASH') {
        return cashApi.createTransfer({
          fromPaymentSourceId: fromSourceId,
          toWalletId: walletId,
          amount: Number(amount),
          transferDate: date,
          description: description.trim() || 'Bank to Cash withdrawal',
        });
      }
      return cashApi.createTransaction({
        walletId,
        type: kind,
        amount: Number(amount),
        direction: kind === 'ADJUSTMENT' ? direction : undefined,
        description: description.trim(),
        transactionDate: date,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cash'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      navigation.goBack();
    },
    onError: (err) => setErrorMsg(extractApiErrorMessage(err)),
  });

  const handleSave = () => {
    if (!amount || Number(amount) <= 0) {
      setErrorMsg('Enter a valid positive amount');
      return;
    }
    if (kind !== 'BANK_TO_CASH' && !description.trim()) {
      setErrorMsg('Description is required');
      return;
    }
    if (kind === 'BANK_TO_CASH' && !fromSourceId) {
      setErrorMsg('Select the source bank/card account');
      return;
    }
    setErrorMsg(null);
    mutation.mutate();
  };

  return (
    <View style={styles.screen}>
      <HeaderBar title="Cash Entry" onBack={() => navigation.goBack()} />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text style={styles.label}>Transaction Type</Text>
        <View style={styles.chipRow}>
          {[
            { key: 'ADDITION', label: 'Cash Added' },
            { key: 'BANK_TO_CASH', label: 'Bank → Cash Transfer' },
            { key: 'WITHDRAWAL', label: 'Cash Withdrawal' },
            { key: 'OPENING', label: 'Opening Balance' },
            { key: 'ADJUSTMENT', label: 'Adjustment' },
          ].map((opt) => (
            <TouchableOpacity
              key={opt.key}
              style={[styles.chip, kind === opt.key && styles.chipActive]}
              onPress={() => setKind(opt.key as EntryKind)}
            >
              <Text style={[styles.chipText, kind === opt.key && { color: '#FFFFFF' }]}>
                {opt.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {kind === 'BANK_TO_CASH' ? (
          <>
            <Text style={styles.note}>
              Bank-to-Cash transfers increase your cash wallet balance without inflating expense totals.
            </Text>
            <Text style={styles.label}>From Bank / Payment Source</Text>
            <View style={styles.chipRow}>
              {(sourcesQuery.data ?? [])
                .filter((s) => s.type !== 'CASH')
                .map((src) => (
                  <TouchableOpacity
                    key={src.id}
                    style={[styles.chip, fromSourceId === src.id && styles.chipActive]}
                    onPress={() => setFromSourceId(src.id)}
                  >
                    <Text style={[styles.chipText, fromSourceId === src.id && { color: '#FFFFFF' }]}>
                      {src.nickname}
                    </Text>
                  </TouchableOpacity>
                ))}
            </View>
          </>
        ) : null}

        {kind === 'ADJUSTMENT' ? (
          <View style={[styles.chipRow, { marginTop: 12 }]}>
            {(['IN', 'OUT'] as const).map((d) => (
              <TouchableOpacity
                key={d}
                style={[styles.chip, direction === d && styles.chipActive]}
                onPress={() => setDirection(d)}
              >
                <Text style={[styles.chipText, direction === d && { color: '#FFFFFF' }]}>
                  {d === 'IN' ? 'Add (+)' : 'Subtract (-)'}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        ) : null}

        <Text style={styles.label}>Amount (₹)</Text>
        <TextInput
          style={styles.input}
          value={amount}
          onChangeText={setAmount}
          keyboardType="decimal-pad"
          placeholder="0.00"
        />

        <Text style={styles.label}>Description</Text>
        <TextInput
          style={styles.input}
          value={description}
          onChangeText={setDescription}
          placeholder="e.g. ATM cash withdrawal"
        />

        <Text style={styles.label}>Date (YYYY-MM-DD)</Text>
        <TextInput style={styles.input} value={date} onChangeText={setDate} />

        {errorMsg ? <Text style={styles.errorText}>{errorMsg}</Text> : null}

        <View style={{ marginTop: SPACING.lg }}>
          <AccessibleButton
            title="Save Cash Transaction"
            icon="check"
            loading={mutation.isPending}
            onPress={handleSave}
          />
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.background },
  content: { padding: SPACING.md, paddingBottom: 40 },
  label: { ...TYPOGRAPHY.bodyLarge, fontWeight: '700', marginTop: SPACING.md, marginBottom: 6 },
  note: {
    backgroundColor: COLORS.primaryLight,
    padding: 12,
    borderRadius: 10,
    marginTop: 10,
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.secondary,
  },
  input: {
    backgroundColor: COLORS.surface,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    minHeight: 52,
    fontSize: 16,
  },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
  },
  chipActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  chipText: { fontWeight: '700', fontSize: 13 },
  errorText: { color: COLORS.error, fontWeight: '700', marginTop: 12 },
});
