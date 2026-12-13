import React, { useState } from 'react';
import {
  Modal,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { masterDataApi } from '../../services/api.service';
import { extractApiErrorMessage } from '../../services/apiClient';
import { COLORS, SPACING, TYPOGRAPHY } from '../../theme/theme';
import { PaymentSource, PaymentType } from '../../types/models';
import { AccessibleButton } from '../common/StateComponents';

const TYPES: PaymentType[] = ['UPI', 'BANK_ACCOUNT', 'DEBIT_CARD', 'CREDIT_CARD', 'CASH', 'OTHER'];

export function QuickPaymentSourceModal({
  visible,
  onClose,
  onCreated,
}: {
  visible: boolean;
  onClose: () => void;
  onCreated: (created: PaymentSource) => void;
}) {
  const queryClient = useQueryClient();
  const [nickname, setNickname] = useState('');
  const [provider, setProvider] = useState('');
  const [type, setType] = useState<PaymentType>('UPI');
  const [lastFourDigits, setLastFourDigits] = useState('');
  const [currentBalance, setCurrentBalance] = useState('0');
  const [isShared, setIsShared] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const mutation = useMutation({
    mutationFn: () =>
      masterDataApi.createPaymentSource({
        nickname: nickname.trim(),
        provider: provider.trim(),
        type,
        lastFourDigits: lastFourDigits.trim() || null,
        currentBalance: Number(currentBalance || 0),
        isShared,
      }),
    onSuccess: (created) => {
      queryClient.invalidateQueries({ queryKey: ['payment-sources'] });
      setNickname('');
      setProvider('');
      setLastFourDigits('');
      setCurrentBalance('0');
      setErrorMsg(null);
      onCreated(created);
      onClose();
    },
    onError: (err) => setErrorMsg(extractApiErrorMessage(err)),
  });

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.modalCard}>
          <View style={styles.header}>
            <Text style={styles.title}>Add Bank / UPI / Card</Text>
            <TouchableOpacity onPress={onClose}>
              <MaterialCommunityIcons name="close" size={24} color={COLORS.textPrimary} />
            </TouchableOpacity>
          </View>

          <ScrollView keyboardShouldPersistTaps="handled">
            <Text style={styles.label}>Account Nickname *</Text>
            <TextInput
              style={styles.input}
              value={nickname}
              onChangeText={setNickname}
              placeholder="e.g. HDFC GPay / SBI Savings"
            />

            <Text style={styles.label}>Bank / Provider Name *</Text>
            <TextInput
              style={styles.input}
              value={provider}
              onChangeText={setProvider}
              placeholder="e.g. HDFC Bank / Google Pay"
            />

            <Text style={styles.label}>Account Type</Text>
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
              <Text style={styles.switchLabel}>Shared Family Account</Text>
              <Switch value={isShared} onValueChange={setIsShared} />
            </View>

            {errorMsg ? <Text style={styles.err}>{errorMsg}</Text> : null}

            <View style={{ marginTop: SPACING.md }}>
              <AccessibleButton
                title="Save & Select Account"
                icon="check"
                loading={mutation.isPending}
                onPress={() => {
                  if (!nickname.trim() || !provider.trim()) {
                    setErrorMsg('Account nickname and bank/provider are required');
                    return;
                  }
                  if (lastFourDigits.trim() && !/^\d{4}$/.test(lastFourDigits.trim())) {
                    setErrorMsg('Last 4 digits must be 4 numeric digits');
                    return;
                  }
                  mutation.mutate();
                }}
              />
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(15, 23, 42, 0.55)', justifyContent: 'flex-end' },
  modalCard: {
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: SPACING.md,
    maxHeight: '85%',
  },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  title: { ...TYPOGRAPHY.h2 },
  label: { ...TYPOGRAPHY.bodyLarge, fontWeight: '700', marginTop: 12, marginBottom: 6 },
  input: {
    backgroundColor: COLORS.background,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    minHeight: 46,
    fontSize: 15,
  },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  chipActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  chipText: { fontSize: 12, fontWeight: '700' },
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 12,
  },
  switchLabel: { fontSize: 15, fontWeight: '700' },
  err: { color: COLORS.error, fontWeight: '700', marginTop: 10 },
});
