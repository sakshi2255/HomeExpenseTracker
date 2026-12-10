import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { membersApi } from '../../services/api.service';
import { extractApiErrorMessage } from '../../services/apiClient';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { COLORS, SPACING, TYPOGRAPHY } from '../../theme/theme';
import { HeaderBar } from '../../components/navigation/HeaderBar';
import { AccessibleButton, AssistedBanner, LoadingState } from '../../components/common/StateComponents';
import { RootStackParamList } from '../../navigation/types';

type Props = NativeStackScreenProps<RootStackParamList, 'AssistedAccess'>;

export function AssistedAccessScreen({ navigation }: Props) {
  const { user, startAssistedMode, endAssistedMode, entryMode } = useAuth();
  const { t } = useLanguage();
  const [selectedOwnerId, setSelectedOwnerId] = useState<number | null>(null);
  const [reason, setReason] = useState('Helping family member record expense');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const { data: members, isLoading } = useQuery({
    queryKey: ['members'],
    queryFn: membersApi.list,
  });

  const eligibleMembers = (members ?? []).filter(
    (m: { id: number; status: string }) => m.id !== user?.id && m.status === 'ACTIVE',
  );

  const handleStart = async () => {
    if (!selectedOwnerId) {
      setErrorMsg('Please select a family member to assist');
      return;
    }
    try {
      setSubmitting(true);
      setErrorMsg(null);
      await startAssistedMode(selectedOwnerId, reason.trim());
      navigation.goBack();
    } catch (err) {
      setErrorMsg(extractApiErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <View style={styles.screen}>
      <HeaderBar title={t('assistedAccess')} onBack={() => navigation.goBack()} />
      <AssistedBanner />
      {isLoading ? (
        <LoadingState />
      ) : (
        <ScrollView contentContainerStyle={styles.container}>
          <View style={styles.infoBox}>
            <Text style={styles.infoText}>
              Dual-identity attribution is active. Every action you perform will record BOTH the
              account owner and you ({user?.displayName}) as the actual operator in audit logs.
            </Text>
          </View>

          {entryMode === 'ASSISTED' ? (
            <View style={{ marginBottom: SPACING.md }}>
              <AccessibleButton
                title={t('endAssistedSession')}
                variant="secondary"
                icon="account-check"
                onPress={async () => {
                  await endAssistedMode();
                  navigation.goBack();
                }}
              />
            </View>
          ) : null}

          <Text style={styles.label}>Select Family Member to Assist</Text>
          {eligibleMembers.map((m: { id: number; displayName: string; fullName: string }) => {
            const selected = selectedOwnerId === m.id;
            return (
              <TouchableOpacity
                key={m.id}
                style={[styles.memberRow, selected && styles.memberRowSelected]}
                onPress={() => setSelectedOwnerId(m.id)}
              >
                <Text style={[styles.memberName, selected && { color: COLORS.primary }]}>
                  {m.displayName} ({m.fullName})
                </Text>
              </TouchableOpacity>
            );
          })}

          <Text style={styles.label}>Reason for Assisted Access</Text>
          <TextInput
            style={styles.input}
            value={reason}
            onChangeText={setReason}
            placeholder="e.g. Forgot PIN"
          />

          {errorMsg ? <Text style={styles.errorText}>{errorMsg}</Text> : null}

          <View style={{ marginTop: SPACING.lg }}>
            <AccessibleButton
              title="Start Assisted Session"
              icon="account-switch"
              loading={submitting}
              onPress={handleStart}
            />
          </View>
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.background },
  container: { padding: SPACING.md },
  infoBox: {
    backgroundColor: COLORS.primaryLight,
    padding: SPACING.md,
    borderRadius: 12,
    marginBottom: SPACING.md,
  },
  infoText: { fontSize: 14, color: COLORS.secondary, lineHeight: 20, fontWeight: '600' },
  label: { ...TYPOGRAPHY.bodyLarge, fontWeight: '700', marginTop: SPACING.md, marginBottom: 8 },
  memberRow: {
    backgroundColor: COLORS.surface,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    borderRadius: 12,
    padding: SPACING.md,
    marginBottom: 8,
  },
  memberRowSelected: { borderColor: COLORS.primary, backgroundColor: COLORS.primaryLight },
  memberName: { fontSize: 16, fontWeight: '700', color: COLORS.textPrimary },
  input: {
    backgroundColor: COLORS.surface,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    minHeight: 52,
    fontSize: 16,
  },
  errorText: { color: COLORS.error, fontWeight: '700', marginTop: 10 },
});
