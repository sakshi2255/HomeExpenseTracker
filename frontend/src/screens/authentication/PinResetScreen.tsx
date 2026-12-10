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

type Props = NativeStackScreenProps<RootStackParamList, 'PinReset'>;

export function PinResetScreen({ route, navigation }: Props) {
  const targetUserId = route.params?.targetUserId;
  const targetName = route.params?.targetName;
  const { t } = useLanguage();

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPin, setNewPin] = useState('');
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    if (!/^\d{4}(\d{2})?$/.test(newPin)) {
      setErr('PIN must be 4 or 6 numeric digits');
      return;
    }
    try {
      setLoading(true);
      setErr(null);
      await authApi.resetPin({
        ...(targetUserId ? { targetUserId } : { currentPassword }),
        newPin,
      });
      setMsg('PIN updated successfully!');
      setNewPin('');
      setCurrentPassword('');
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
        subtitle={targetName ? `Member: ${targetName}` : 'Update your login PIN'}
        onBack={() => navigation.goBack()}
      />
      <ScrollView contentContainerStyle={styles.container}>
        {!targetUserId ? (
          <>
            <Text style={styles.label}>Current Password</Text>
            <TextInput
              style={styles.input}
              value={currentPassword}
              onChangeText={setCurrentPassword}
              secureTextEntry
              placeholder="Enter your password"
            />
          </>
        ) : null}

        <Text style={styles.label}>New 4 or 6 Digit PIN</Text>
        <TextInput
          style={styles.input}
          value={newPin}
          onChangeText={setNewPin}
          keyboardType="number-pad"
          maxLength={6}
          secureTextEntry
          placeholder="e.g. 2468"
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
  container: { padding: SPACING.md },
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
