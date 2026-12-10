import React, { useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { extractApiErrorMessage } from '../../services/apiClient';
import { COLORS, SPACING, TYPOGRAPHY } from '../../theme/theme';
import { getInitials } from '../../utils/formatters';
import { HeaderBar } from '../../components/navigation/HeaderBar';
import { AccessibleButton } from '../../components/common/StateComponents';
import { AuthStackParamList } from '../../navigation/types';

type Props = NativeStackScreenProps<AuthStackParamList, 'PinLogin'>;

const DIGITS = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];

export function PinLoginScreen({ route, navigation }: Props) {
  const { profile } = route.params;
  const { loginWithPin } = useAuth();
  const { t } = useLanguage();
  const [pin, setPin] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const maxLength = profile.pinLength === 6 ? 6 : 4;

  const handleDigit = (d: string) => {
    setErrorMsg(null);
    if (pin.length < 6) {
      setPin((prev) => prev + d);
    }
  };

  const handleBackspace = () => {
    setErrorMsg(null);
    setPin((prev) => prev.slice(0, -1));
  };

  const handleSubmit = async () => {
    if (pin.length !== 4 && pin.length !== 6) {
      setErrorMsg(`Please enter a ${maxLength}-digit PIN`);
      return;
    }
    try {
      setSubmitting(true);
      setErrorMsg(null);
      await loginWithPin(profile.id, pin);
    } catch (err) {
      setErrorMsg(extractApiErrorMessage(err));
      setPin('');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <View style={styles.screen}>
      <HeaderBar
        title={profile.displayName}
        subtitle={t('enterPin')}
        onBack={() => navigation.goBack()}
      />
      <View style={styles.container}>
        <View style={[styles.avatar, { backgroundColor: profile.avatarColor }]}>
          <Text style={styles.avatarText}>{getInitials(profile.displayName)}</Text>
        </View>
        <Text style={styles.title}>{t('enterPin')}</Text>

        <View style={styles.dotsRow}>
          {Array.from({ length: maxLength }).map((_, idx) => (
            <View
              key={idx}
              style={[styles.dot, idx < pin.length && styles.dotFilled]}
            />
          ))}
        </View>

        {errorMsg ? <Text style={styles.errorText}>{errorMsg}</Text> : null}

        <View style={styles.keypad}>
          {DIGITS.map((d) => (
            <TouchableOpacity key={d} style={styles.keyBtn} onPress={() => handleDigit(d)}>
              <Text style={styles.keyText}>{d}</Text>
            </TouchableOpacity>
          ))}
          <TouchableOpacity
            style={styles.keyBtn}
            onPress={() => navigation.navigate('PasswordLogin', { profile })}
          >
            <MaterialCommunityIcons name="form-textbox-password" size={26} color={COLORS.primary} />
          </TouchableOpacity>
          <TouchableOpacity style={styles.keyBtn} onPress={() => handleDigit('0')}>
            <Text style={styles.keyText}>0</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.keyBtn} onPress={handleBackspace}>
            <MaterialCommunityIcons name="backspace-outline" size={26} color={COLORS.secondary} />
          </TouchableOpacity>
        </View>

        <View style={{ width: '100%', marginTop: SPACING.md }}>
          <AccessibleButton
            title={t('signIn')}
            icon="login"
            loading={submitting}
            onPress={handleSubmit}
          />
        </View>

        <TouchableOpacity
          style={styles.altLink}
          onPress={() => navigation.navigate('PasswordLogin', { profile })}
        >
          <Text style={styles.altLinkText}>{t('usePasswordInstead')}</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.background },
  container: { flex: 1, alignItems: 'center', padding: SPACING.lg, justifyContent: 'center' },
  avatar: {
    width: 68,
    height: 68,
    borderRadius: 34,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  avatarText: { fontSize: 24, fontWeight: '800', color: '#FFFFFF' },
  title: { ...TYPOGRAPHY.h2, marginBottom: 16 },
  dotsRow: { flexDirection: 'row', gap: 14, marginBottom: 18 },
  dot: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 2,
    borderColor: COLORS.primary,
    backgroundColor: 'transparent',
  },
  dotFilled: { backgroundColor: COLORS.primary },
  errorText: {
    color: COLORS.error,
    fontWeight: '700',
    fontSize: 14,
    marginBottom: 12,
    textAlign: 'center',
  },
  keypad: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    width: 270,
    justifyContent: 'space-between',
    gap: 12,
  },
  keyBtn: {
    width: 78,
    height: 64,
    borderRadius: 16,
    backgroundColor: COLORS.surface,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  keyText: { fontSize: 26, fontWeight: '700', color: COLORS.secondary },
  altLink: { marginTop: SPACING.md, padding: 8 },
  altLinkText: { fontSize: 15, fontWeight: '700', color: COLORS.primary },
});
