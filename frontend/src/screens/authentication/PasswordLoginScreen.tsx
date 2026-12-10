import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { extractApiErrorMessage } from '../../services/apiClient';
import { COLORS, SPACING, TYPOGRAPHY } from '../../theme/theme';
import { HeaderBar } from '../../components/navigation/HeaderBar';
import { AccessibleButton } from '../../components/common/StateComponents';
import { AuthStackParamList } from '../../navigation/types';

type Props = NativeStackScreenProps<AuthStackParamList, 'PasswordLogin'>;

export function PasswordLoginScreen({ route, navigation }: Props) {
  const profile = route.params?.profile;
  const { loginWithPassword } = useAuth();
  const { t } = useLanguage();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    if (!password || (!profile && !email.trim())) {
      setErrorMsg('Please enter required login credentials');
      return;
    }
    try {
      setLoading(true);
      setErrorMsg(null);
      await loginWithPassword({
        ...(profile ? { userId: profile.id } : { email: email.trim() }),
        password,
      });
    } catch (err) {
      setErrorMsg(extractApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.screen}>
      <HeaderBar
        title={profile ? profile.displayName : t('passwordLogin')}
        subtitle={t('appName')}
        onBack={() => navigation.goBack()}
      />
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <Text style={styles.heading}>{t('passwordLogin')}</Text>
        {profile ? (
          <Text style={styles.memberLabel}>Signing in as {profile.fullName}</Text>
        ) : (
          <>
            <Text style={styles.label}>Email Address</Text>
            <TextInput
              style={styles.input}
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              keyboardType="email-address"
              placeholder="admin@familyhousehold.local"
              placeholderTextColor={COLORS.textMuted}
            />
          </>
        )}

        <Text style={styles.label}>Password</Text>
        <View style={styles.passwordWrap}>
          <TextInput
            style={styles.passwordInput}
            value={password}
            onChangeText={setPassword}
            secureTextEntry={!showPassword}
            placeholder="Enter password"
            placeholderTextColor={COLORS.textMuted}
          />
          <TouchableOpacity onPress={() => setShowPassword((s) => !s)} style={{ padding: 8 }}>
            <MaterialCommunityIcons
              name={showPassword ? 'eye-off' : 'eye'}
              size={24}
              color={COLORS.textSecondary}
            />
          </TouchableOpacity>
        </View>

        {errorMsg ? <Text style={styles.errorText}>{errorMsg}</Text> : null}

        <View style={{ marginTop: SPACING.lg }}>
          <AccessibleButton title={t('signIn')} icon="login" loading={loading} onPress={handleLogin} />
        </View>

        {profile?.hasPin ? (
          <TouchableOpacity
            style={styles.linkBtn}
            onPress={() => navigation.replace('PinLogin', { profile })}
          >
            <Text style={styles.linkText}>{t('usePinInstead')}</Text>
          </TouchableOpacity>
        ) : null}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.background },
  container: { padding: SPACING.lg },
  heading: { ...TYPOGRAPHY.h1, marginBottom: 8 },
  memberLabel: { ...TYPOGRAPHY.bodyLarge, color: COLORS.primary, marginBottom: SPACING.md },
  label: { ...TYPOGRAPHY.bodyLarge, fontWeight: '700', marginTop: SPACING.md, marginBottom: 6 },
  input: {
    backgroundColor: COLORS.surface,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    minHeight: 54,
    fontSize: 16,
    color: COLORS.textPrimary,
  },
  passwordWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingLeft: 14,
    paddingRight: 6,
    minHeight: 54,
  },
  passwordInput: { flex: 1, fontSize: 16, color: COLORS.textPrimary },
  errorText: { color: COLORS.error, fontWeight: '700', marginTop: 12, fontSize: 14 },
  linkBtn: { marginTop: SPACING.md, alignItems: 'center', padding: 12 },
  linkText: { color: COLORS.primary, fontSize: 16, fontWeight: '700' },
});
