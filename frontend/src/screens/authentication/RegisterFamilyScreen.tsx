import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';
import { extractApiErrorMessage } from '../../services/apiClient';
import { COLORS, SPACING, TYPOGRAPHY } from '../../theme/theme';
import { HeaderBar } from '../../components/navigation/HeaderBar';
import { AccessibleButton } from '../../components/common/StateComponents';
import { AuthStackParamList } from '../../navigation/types';

type Props = NativeStackScreenProps<AuthStackParamList, 'RegisterFamily'>;

export function RegisterFamilyScreen({ navigation }: Props) {
  const { registerFamily } = useAuth();

  const [householdName, setHouseholdName] = useState('');
  const [familyPin, setFamilyPin] = useState('');
  const [fullName, setFullName] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [pin, setPin] = useState('');
  const [preferredLanguage, setPreferredLanguage] = useState<'en' | 'gu'>('en');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleRegister = async () => {
    if (!householdName.trim() || !fullName.trim() || !displayName.trim() || !email.trim()) {
      setErrorMsg('Please fill in family name, your full name, display name, and email');
      return;
    }
    if (!/^\d{4}$/.test(familyPin.trim())) {
      setErrorMsg('Shared Family PIN must be exactly 4 numeric digits');
      return;
    }
    if (password.length < 8) {
      setErrorMsg('Password must be at least 8 characters');
      return;
    }
    if (password !== confirmPassword) {
      setErrorMsg('Passwords do not match');
      return;
    }
    if (pin.trim() && !/^\d{4}(\d{2})?$/.test(pin.trim())) {
      setErrorMsg('Personal PIN must be 4 or 6 numeric digits (or leave blank)');
      return;
    }

    try {
      setLoading(true);
      setErrorMsg(null);
      await registerFamily({
        householdName: householdName.trim(),
        familyPin: familyPin.trim(),
        fullName: fullName.trim(),
        displayName: displayName.trim(),
        email: email.trim(),
        phone: phone.trim() || null,
        password,
        pin: pin.trim() || undefined,
        preferredLanguage,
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
        title="Register New Family"
        subtitle="Create family & shared 4-digit Family PIN"
        onBack={() => navigation.goBack()}
      />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text style={styles.label}>Family / Household Name</Text>
        <TextInput
          style={styles.input}
          value={householdName}
          onChangeText={setHouseholdName}
          placeholder="e.g. Shah Family"
          placeholderTextColor={COLORS.textMuted}
        />

        <Text style={styles.label}>Shared 4-Digit Family PIN (For All Family Members)</Text>
        <TextInput
          style={styles.input}
          value={familyPin}
          onChangeText={setFamilyPin}
          keyboardType="number-pad"
          maxLength={4}
          secureTextEntry
          placeholder="4 digits (e.g. 4321)"
          placeholderTextColor={COLORS.textMuted}
        />

        <Text style={styles.label}>Your Full Name</Text>
        <TextInput
          style={styles.input}
          value={fullName}
          onChangeText={setFullName}
          placeholder="Enter full name"
          placeholderTextColor={COLORS.textMuted}
        />

        <Text style={styles.label}>Short Display Name (Name Tile)</Text>
        <TextInput
          style={styles.input}
          value={displayName}
          onChangeText={setDisplayName}
          placeholder="e.g. Dad / Raj"
          placeholderTextColor={COLORS.textMuted}
        />

        <Text style={styles.label}>Email Address</Text>
        <TextInput
          style={styles.input}
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          keyboardType="email-address"
          placeholder="you@example.com"
          placeholderTextColor={COLORS.textMuted}
        />

        <Text style={styles.label}>Phone Number (Optional)</Text>
        <TextInput
          style={styles.input}
          value={phone}
          onChangeText={setPhone}
          keyboardType="phone-pad"
          placeholder="+91..."
          placeholderTextColor={COLORS.textMuted}
        />

        <Text style={styles.label}>Password (min 8 characters)</Text>
        <View style={styles.passwordWrap}>
          <TextInput
            style={styles.passwordInput}
            value={password}
            onChangeText={setPassword}
            secureTextEntry={!showPassword}
            placeholder="Create password"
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

        <Text style={styles.label}>Confirm Password</Text>
        <TextInput
          style={styles.input}
          value={confirmPassword}
          onChangeText={setConfirmPassword}
          secureTextEntry={!showPassword}
          placeholder="Re-enter password"
          placeholderTextColor={COLORS.textMuted}
        />

        <Text style={styles.label}>Personal Quick PIN (4 or 6 digits, Optional)</Text>
        <TextInput
          style={styles.input}
          value={pin}
          onChangeText={setPin}
          keyboardType="number-pad"
          maxLength={6}
          secureTextEntry
          placeholder="Optional personal PIN"
          placeholderTextColor={COLORS.textMuted}
        />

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

        {errorMsg ? <Text style={styles.errorText}>{errorMsg}</Text> : null}

        <View style={{ marginTop: SPACING.lg }}>
          <AccessibleButton
            title="Register Family & Continue"
            icon="home-plus"
            loading={loading}
            onPress={handleRegister}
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
  input: {
    backgroundColor: COLORS.surface,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    minHeight: 52,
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
    minHeight: 52,
  },
  passwordInput: { flex: 1, fontSize: 16, color: COLORS.textPrimary },
  row: { flexDirection: 'row', gap: 10 },
  chip: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
  },
  chipActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  chipText: { fontWeight: '700', fontSize: 14 },
  errorText: { color: COLORS.error, fontWeight: '700', marginTop: 12, fontSize: 14 },
});
