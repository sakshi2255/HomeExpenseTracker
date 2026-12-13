import React, { useState } from 'react';
import { ScrollView, StyleSheet, Switch, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { masterDataApi } from '../../services/api.service';
import { extractApiErrorMessage } from '../../services/apiClient';
import { COLORS, SPACING, TYPOGRAPHY } from '../../theme/theme';
import { HeaderBar } from '../../components/navigation/HeaderBar';
import { AccessibleButton } from '../../components/common/StateComponents';
import { PaymentType } from '../../types/models';
import { RootStackParamList } from '../../navigation/types';

type Props = NativeStackScreenProps<RootStackParamList, 'AddPaymentSource'>;

const TYPES: PaymentType[] = ['UPI', 'BANK_ACCOUNT', 'DEBIT_CARD', 'CREDIT_CARD', 'CASH', 'OTHER'];

export function AddPaymentSourceScreen({ route, navigation }: Props) {
  const existing = route.params?.source;
  const queryClient = useQueryClient();

  const [nickname, setNickname] = useState(existing?.nickname ?? '');
  const [provider, setProvider] = useState(existing?.provider ?? '');
  const [type, setType] = useState<PaymentType>(existing?.type ?? 'UPI');
  const [lastFourDigits, setLastFourDigits] = useState(existing?.lastFourDigits ?? '');
  const [currentBalance, setCurrentBalance] = useState(
    existing?.currentBalance !== undefined ? String(existing.currentBalance) : '0',
  );
  const [isShared, setIsShared] = useState(existing?.isShared ?? false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const mutation = useMutation({
    mutationFn: () => {
      const payload = {
        nickname: nickname.trim(),
        provider: provider.trim(),
        type,
        lastFourDigits: lastFourDigits.trim() || null,
        currentBalance: Number(currentBalance || 0),
        isShared,
      };
      if (existing) {
        return masterDataApi.updatePaymentSource(existing.id, payload);
      }
      return masterDataApi.createPaymentSource(payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['payment-sources'] });
      navigation.goBack();
    },
    onError: (err) => setErrorMsg(extractApiErrorMessage(err)),
  });

  const handleSave = () => {
    if (!nickname.trim() || !provider.trim()) {
      setErrorMsg('Nickname and provider are required');
      return;
    }
    if (lastFourDigits.trim() && !/^\d{4}$/.test(lastFourDigits.trim())) {
      setErrorMsg('Last 4 digits must be exactly 4 numeric digits');
      return;
    }
    setErrorMsg(null);
    mutation.mutate();
  };

  return (
    <View style={styles.screen}>
      <HeaderBar
        title={existing ? 'Edit Payment Source' : 'Add Payment Source'}
        onBack={() => navigation.goBack()}
      />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.secBanner}>
          <Text style={styles.secText}>
            Security policy: Never enter full card numbers, CVV, bank passwords, or UPI PINs. Only
            the last 4 digits are allowed.
          </Text>
        </View>

        <Text style={styles.label}>Account Nickname</Text>
        <TextInput
          style={styles.input}
          value={nickname}
          onChangeText={setNickname}
          placeholder="e.g. HDFC Main UPI"
        />

        <Text style={styles.label}>Provider / Bank Name</Text>
        <TextInput
          style={styles.input}
          value={provider}
          onChangeText={setProvider}
          placeholder="e.g. HDFC Bank / Google Pay"
        />

        <Text style={styles.label}>Payment Type</Text>
        <View style={styles.chipRow}>
          {TYPES.map((t) => (
            <TouchableOpacity
              key={t}
              style={[styles.chip, type === t && styles.chipActive]}
              onPress={() => setType(t)}
            >
              <Text style={[styles.chipText, type === t && { color: '#FFFFFF' }]}>{t}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <Text style={styles.label}>Last 4 Digits (Optional)</Text>
        <TextInput
          style={styles.input}
          value={lastFourDigits}
          onChangeText={setLastFourDigits}
          keyboardType="number-pad"
          maxLength={4}
          placeholder="e.g. 4321"
        />

        <Text style={styles.label}>Current Account Balance (₹)</Text>
        <TextInput
          style={styles.input}
          value={currentBalance}
          onChangeText={setCurrentBalance}
          keyboardType="decimal-pad"
          placeholder="0.00"
        />

        <View style={styles.switchRow}>
          <Text style={styles.switchText}>Shared Household Source</Text>
          <Switch value={isShared} onValueChange={setIsShared} />
        </View>

        {errorMsg ? <Text style={styles.errorText}>{errorMsg}</Text> : null}

        <View style={{ marginTop: SPACING.lg }}>
          <AccessibleButton
            title={existing ? 'Update Payment Source' : 'Save Payment Source'}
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
  secBanner: { backgroundColor: COLORS.warningLight, padding: 12, borderRadius: 10 },
  secText: { fontSize: 13, fontWeight: '600', color: COLORS.secondary },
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
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
  },
  chipActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  chipText: { fontWeight: '700', fontSize: 13 },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.surface,
    padding: SPACING.md,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginTop: SPACING.md,
  },
  switchText: { fontSize: 16, fontWeight: '700' },
  errorText: { color: COLORS.error, fontWeight: '700', marginTop: 12 },
});
