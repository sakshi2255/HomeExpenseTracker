import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useMutation } from '@tanstack/react-query';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { membersApi } from '../../services/api.service';
import { extractApiErrorMessage } from '../../services/apiClient';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { COLORS, SPACING, TYPOGRAPHY } from '../../theme/theme';
import { HeaderBar } from '../../components/navigation/HeaderBar';
import { AccessibleButton } from '../../components/common/StateComponents';
import { ConfirmModal } from '../../components/modals/ConfirmModal';
import { RootStackParamList } from '../../navigation/types';

type Props = NativeStackScreenProps<RootStackParamList, 'ProfileSettings'>;

export function ProfileSettingsScreen({ navigation }: Props) {
  const { user, refreshSessionUser, logout } = useAuth();
  const { t } = useLanguage();
  const [displayName, setDisplayName] = useState(user?.displayName ?? '');
  const [phone, setPhone] = useState('');
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [confirmLogout, setConfirmLogout] = useState(false);

  const mutation = useMutation({
    mutationFn: () =>
      membersApi.updateMyProfile({
        displayName: displayName.trim(),
        phone: phone.trim() || null,
      }),
    onSuccess: async () => {
      await refreshSessionUser();
      setMsg('Profile updated successfully!');
      setErr(null);
    },
    onError: (e) => setErr(extractApiErrorMessage(e)),
  });

  return (
    <View style={styles.screen}>
      <HeaderBar title="Profile Settings" onBack={() => navigation.goBack()} />
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.label}>Full Name (Managed by Admin)</Text>
        <Text style={styles.readOnly}>{user?.fullName}</Text>

        <Text style={styles.label}>Email</Text>
        <Text style={styles.readOnly}>{user?.email ?? 'Not set'}</Text>

        <Text style={styles.label}>Display Name</Text>
        <TextInput style={styles.input} value={displayName} onChangeText={setDisplayName} />

        <Text style={styles.label}>Phone Number</Text>
        <TextInput
          style={styles.input}
          value={phone}
          onChangeText={setPhone}
          keyboardType="phone-pad"
        />

        {err ? <Text style={styles.err}>{err}</Text> : null}
        {msg ? <Text style={styles.msg}>{msg}</Text> : null}

        <View style={{ marginTop: SPACING.lg, gap: 12 }}>
          <AccessibleButton
            title="Save Profile"
            icon="check"
            loading={mutation.isPending}
            onPress={() => mutation.mutate()}
          />
          <AccessibleButton
            title={t('logout')}
            variant="danger"
            icon="logout"
            onPress={() => setConfirmLogout(true)}
          />
        </View>
      </ScrollView>

      <ConfirmModal
        visible={confirmLogout}
        title={t('logout')}
        message="Are you sure you want to log out of your account?"
        confirmLabel={t('logout')}
        isDanger
        onCancel={() => setConfirmLogout(false)}
        onConfirm={() => {
          setConfirmLogout(false);
          logout();
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.background },
  content: { padding: SPACING.md, paddingBottom: 40 },
  label: { ...TYPOGRAPHY.bodyLarge, fontWeight: '700', marginTop: SPACING.md, marginBottom: 6 },
  readOnly: {
    backgroundColor: COLORS.surfaceVariant,
    padding: 14,
    borderRadius: 12,
    fontSize: 16,
    color: COLORS.textSecondary,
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
  err: { color: COLORS.error, fontWeight: '700', marginTop: 10 },
  msg: { color: COLORS.success, fontWeight: '700', marginTop: 10 },
});
