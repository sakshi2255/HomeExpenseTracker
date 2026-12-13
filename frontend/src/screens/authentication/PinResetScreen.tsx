import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { authApi } from '../../services/api.service';
import { extractApiErrorMessage } from '../../services/apiClient';
import { COLORS, SPACING, TYPOGRAPHY } from '../../theme/theme';
import { HeaderBar } from '../../components/navigation/HeaderBar';
import { AccessibleButton } from '../../components/common/StateComponents';
import { RootStackParamList } from '../../navigation/types';
import { useLanguage } from '../../context/LanguageContext';
import { useAuth } from '../../context/AuthContext';

type Props = NativeStackScreenProps<RootStackParamList, 'PinReset'>;

export function PinResetScreen({ navigation }: Props) {
  const { user } = useAuth();
  const { t } = useLanguage();

  const [currentFamilyPin, setCurrentFamilyPin] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newFamilyPin, setNewFamilyPin] = useState('');
  const [confirmFamilyPin, setConfirmFamilyPin] = useState('');
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    if (!currentFamilyPin.trim() && !currentPassword.trim()) {
      setErr('Enter your current 4-digit Family PIN or your account password');
      return;
    }
    if (!/^\d{4}$/.test(newFamilyPin.trim())) {
      setErr('New Family PIN must be exactly 4 numeric digits');
      return;
    }
    if (newFamilyPin.trim() !== confirmFamilyPin.trim()) {
      setErr('New Family PINs do not match');
      return;
    }
    try {
      setLoading(true);
      setErr(null);
      await authApi.resetFamilyPin({
        ...(currentFamilyPin.trim() ? { currentFamilyPin: currentFamilyPin.trim() } : {}),
        ...(currentPassword.trim() ? { currentPassword: currentPassword.trim() } : {}),
        newFamilyPin: newFamilyPin.trim(),
      });
      setMsg(`Shared 4-digit Family PIN updated for ${user?.householdName ?? 'your family'}!`);
      setCurrentFamilyPin('');
      setCurrentPassword('');
      setNewFamilyPin('');
      setConfirmFamilyPin('');
    } catch (error) {
      setErr(extractApiErrorMessage(error));
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.screen}>
      <HeaderBar
        title={t('resetPin')}
        subtitle={`Shared PIN for ${user?.householdName ?? 'Household'}`}
        onBack={() => navigation.goBack()}
      />
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <View style={styles.infoCard}>
          <Text style={styles.infoText}>
            The 4-digit Family PIN is shared by all family members to unlock your household and sign
            in. Any family member can reset it here.
          </Text>
        </View>

        <Text style={styles.label}>Current 4-Digit Family PIN (if known)</Text>
        <TextInput
          style={styles.input}
          value={currentFamilyPin}
          onChangeText={setCurrentFamilyPin}
          keyboardType="number-pad"
          maxLength={4}
          secureTextEntry
          placeholder="••••"
        />

        <Text style={styles.label}>OR Your Account Password (if you forgot Family PIN)</Text>
        <TextInput
          style={styles.input}
          value={currentPassword}
          onChangeText={setCurrentPassword}
          secureTextEntry
          placeholder="Enter your password"
        />

        <Text style={styles.label}>New 4-Digit Family PIN *</Text>
        <TextInput
          style={styles.input}
          value={newFamilyPin}
          onChangeText={setNewFamilyPin}
          keyboardType="number-pad"
          maxLength={4}
          secureTextEntry
          placeholder="4 digits (e.g. 5565)"
        />

        <Text style={styles.label}>Confirm New 4-Digit Family PIN *</Text>
        <TextInput
          style={styles.input}
          value={confirmFamilyPin}
          onChangeText={setConfirmFamilyPin}
          keyboardType="number-pad"
          maxLength={4}
          secureTextEntry
          placeholder="Re-enter 4 digits"
        />

        {err ? <Text style={styles.errorText}>{err}</Text> : null}
        {msg ? <Text style={styles.successText}>{msg}</Text> : null}

        <View style={{ marginTop: SPACING.lg }}>
          <AccessibleButton title={t('resetPin')} icon="lock-reset" loading={loading} onPress={handleSubmit} />
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.background },
  container: { padding: SPACING.md, paddingBottom: 40 },
  infoCard: {
    backgroundColor: COLORS.primaryLight,
    padding: 12,
    borderRadius: 12,
    marginBottom: 4,
  },
  infoText: { fontSize: 13, fontWeight: '600', color: COLORS.secondary },
  label: { ...TYPOGRAPHY.bodyLarge, fontWeight: '700', marginTop: SPACING.md, marginBottom: 6 },
  input: {
    backgroundColor: COLORS.surface,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    minHeight: 54,
    fontSize: 18,
  },
  errorText: { color: COLORS.error, fontWeight: '700', marginTop: 10 },
  successText: { color: COLORS.success, fontWeight: '700', marginTop: 10 },
});
