import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { membersApi } from '../../services/api.service';
import { extractApiErrorMessage } from '../../services/apiClient';
import { COLORS, SPACING, TYPOGRAPHY } from '../../theme/theme';
import { HeaderBar } from '../../components/navigation/HeaderBar';
import { AccessibleButton } from '../../components/common/StateComponents';
import { RoleCode } from '../../types/models';
import { RootStackParamList } from '../../navigation/types';
import { useAuth } from '../../context/AuthContext';

type Props = NativeStackScreenProps<RootStackParamList, 'AddEditMember'>;

export function AddEditMemberScreen({ route, navigation }: Props) {
  const existing = route.params?.member;
  const queryClient = useQueryClient();
  const { user } = useAuth();

  const [fullName, setFullName] = useState(existing?.fullName ?? '');
  const [displayName, setDisplayName] = useState(existing?.displayName ?? '');
  const [email, setEmail] = useState(existing?.email ?? '');
  const [phone, setPhone] = useState(existing?.phone ?? '');
  const [roleCode, setRoleCode] = useState<RoleCode>(existing?.roleCode ?? 'FAMILY_MEMBER');
  const [password, setPassword] = useState('');
  const [pin, setPin] = useState('');
  const [preferredLanguage, setPreferredLanguage] = useState<'en' | 'gu'>(
    existing?.preferredLanguage ?? 'en',
  );
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const mutation = useMutation({
    mutationFn: () => {
      if (existing) {
        return membersApi.update(existing.id, {
          fullName: fullName.trim(),
          displayName: displayName.trim(),
          email: email.trim() || null,
          phone: phone.trim() || null,
          roleCode,
          preferredLanguage,
        });
      }
      return membersApi.create({
        fullName: fullName.trim(),
        displayName: displayName.trim(),
        email: email.trim() || null,
        phone: phone.trim() || null,
        roleCode,
        password,
        pin: pin.trim() || undefined,
        preferredLanguage,
        avatarColor: '#0D9488',
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['members'] });
      queryClient.invalidateQueries({ queryKey: ['auth-profiles'] });
      navigation.goBack();
    },
    onError: (err) => setErrorMsg(extractApiErrorMessage(err)),
  });

  const statusMut = useMutation({
    mutationFn: (status: 'ACTIVE' | 'INACTIVE') => membersApi.updateStatus(existing!.id, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['members'] });
      queryClient.invalidateQueries({ queryKey: ['auth-profiles'] });
      navigation.goBack();
    },
    onError: (err) => setErrorMsg(extractApiErrorMessage(err)),
  });

  const grantSelfAssistMut = useMutation({
    mutationFn: () =>
      membersApi.upsertAssistedGrant(existing!.id, {
        granteeId: user!.id,
        isActive: true,
        canAddHomeExpense: true,
        canAddPersonalExpense: false,
        canAddCashTransaction: true,
        canAddDebt: true,
      }),
    onSuccess: () => setErrorMsg('Assisted access granted to you for this member'),
    onError: (err) => setErrorMsg(extractApiErrorMessage(err)),
  });

  return (
    <View style={styles.screen}>
      <HeaderBar
        title={existing ? `Edit ${existing.displayName}` : 'Add Family Member'}
        onBack={() => navigation.goBack()}
      />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text style={styles.label}>Full Name</Text>
        <TextInput style={styles.input} value={fullName} onChangeText={setFullName} />

        <Text style={styles.label}>Short Display Name (Card Label)</Text>
        <TextInput
          style={styles.input}
          value={displayName}
          onChangeText={setDisplayName}
          placeholder="e.g. Mom"
        />

        <Text style={styles.label}>Email (Optional)</Text>
        <TextInput
          style={styles.input}
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          keyboardType="email-address"
        />

        <Text style={styles.label}>Phone (Optional)</Text>
        <TextInput style={styles.input} value={phone} onChangeText={setPhone} keyboardType="phone-pad" />

        <Text style={styles.label}>Role</Text>
        <View style={styles.row}>
          {(['FAMILY_MEMBER', 'ADMIN', 'SUPER_ADMIN'] as RoleCode[]).map((r) => (
            <TouchableOpacity
              key={r}
              style={[styles.chip, roleCode === r && styles.chipActive]}
              onPress={() => setRoleCode(r)}
            >
              <Text style={[styles.chipText, roleCode === r && { color: '#FFFFFF' }]}>{r}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <Text style={styles.label}>Preferred Language</Text>
        <View style={styles.row}>
          {(['en', 'gu'] as const).map((lang) => (
            <TouchableOpacity
              key={lang}
              style={[styles.chip, preferredLanguage === lang && styles.chipActive]}
              onPress={() => setPreferredLanguage(lang)}
            >
              <Text style={[styles.chipText, preferredLanguage === lang && { color: '#FFFFFF' }]}>
                {lang === 'en' ? 'English' : 'ગુજરાતી'}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {!existing ? (
          <>
            <Text style={styles.label}>Initial Password (min 8 chars)</Text>
            <TextInput
              style={styles.input}
              value={password}
              onChangeText={setPassword}
              secureTextEntry
            />
            <Text style={styles.label}>Initial 4 or 6 Digit PIN (Optional)</Text>
            <TextInput
              style={styles.input}
              value={pin}
              onChangeText={setPin}
              keyboardType="number-pad"
              maxLength={6}
            />
          </>
        ) : null}

        {errorMsg ? <Text style={styles.errorText}>{errorMsg}</Text> : null}

        <View style={{ marginTop: SPACING.lg, gap: 12 }}>
          <AccessibleButton
            title={existing ? 'Update Member' : 'Create Member'}
            icon="check"
            loading={mutation.isPending}
            onPress={() => {
              if (!fullName.trim() || !displayName.trim()) {
                setErrorMsg('Full name and display name are required');
                return;
              }
              if (!existing && password.length < 8) {
                setErrorMsg('Password must be at least 8 characters');
                return;
              }
              mutation.mutate();
            }}
          />

          {existing ? (
            <>
              <AccessibleButton
                title="Reset Member PIN"
                variant="outline"
                icon="lock-reset"
                onPress={() =>
                  navigation.navigate('PinReset', {
                    targetUserId: existing.id,
                    targetName: existing.displayName,
                  })
                }
              />
              {existing.id !== user?.id ? (
                <>
                  <AccessibleButton
                    title="Allow Me to Assist This Member"
                    variant="secondary"
                    icon="account-switch"
                    onPress={() => grantSelfAssistMut.mutate()}
                  />
                  <AccessibleButton
                    title={existing.status === 'ACTIVE' ? 'Deactivate Account' : 'Activate Account'}
                    variant={existing.status === 'ACTIVE' ? 'danger' : 'primary'}
                    icon={existing.status === 'ACTIVE' ? 'account-off' : 'account-check'}
                    onPress={() =>
                      statusMut.mutate(existing.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE')
                    }
                  />
                </>
              ) : null}
            </>
          ) : null}
        </View>
      </ScrollView>
    </View>
  );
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
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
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
