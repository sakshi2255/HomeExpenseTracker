import React, { useState } from 'react';
import {
  FlatList,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { authApi } from '../../services/api.service';
import { extractApiErrorMessage } from '../../services/apiClient';
import { useAuth } from '../../context/AuthContext';
import { COLORS, SPACING, TYPOGRAPHY } from '../../theme/theme';
import { getInitials } from '../../utils/formatters';
import { MemberProfileCard } from '../../types/models';
import { useLanguage } from '../../context/LanguageContext';
import {
  AccessibleButton,
  EmptyState,
  ErrorState,
  LoadingState,
} from '../../components/common/StateComponents';
import { HeaderBar } from '../../components/navigation/HeaderBar';
import { AuthStackParamList } from '../../navigation/types';

type Props = NativeStackScreenProps<AuthStackParamList, 'ProfileSelection'>;

export function ProfileSelectionScreen({ navigation }: Props) {
  const { t } = useLanguage();
  const { unlockedFamily, unlockFamily, lockFamily, loginWithFamilyPin, loginWithPassword } = useAuth();

  const [authTab, setAuthTab] = useState<'FAMILY' | 'REGISTER' | 'ADMIN'>('FAMILY');
  const [familyName, setFamilyName] = useState('');
  const [familyPin, setFamilyPin] = useState('');
  const [verifiedFamilyPin, setVerifiedFamilyPin] = useState('');
  const [familyError, setFamilyError] = useState<string | null>(null);
  const [unlocking, setUnlocking] = useState(false);

  const [pendingProfile, setPendingProfile] = useState<MemberProfileCard | null>(null);
  const [modalFamilyPin, setModalFamilyPin] = useState('');
  const [modalError, setModalError] = useState<string | null>(null);
  const [signingInMember, setSigningInMember] = useState(false);

  const [adminEmail, setAdminEmail] = useState('');
  const [adminPassword, setAdminPassword] = useState('');
  const [showAdminPassword, setShowAdminPassword] = useState(false);
  const [adminError, setAdminError] = useState<string | null>(null);
  const [signingInAdmin, setSigningInAdmin] = useState(false);

  const { data: profiles, isLoading, error, refetch } = useQuery({
    queryKey: ['auth-profiles', unlockedFamily?.id ?? 'locked'],
    queryFn: () => authApi.getProfiles(unlockedFamily?.id),
    enabled: Boolean(unlockedFamily?.id),
  });

  const handleUnlockFamily = async () => {
    if (!familyName.trim() || !/^\d{4}$/.test(familyPin.trim())) {
      setFamilyError('Enter your Family Name and 4-digit Family PIN');
      return;
    }
    try {
      setUnlocking(true);
      setFamilyError(null);
      await unlockFamily(familyName.trim(), familyPin.trim());
      setVerifiedFamilyPin(familyPin.trim());
      setFamilyPin('');
    } catch (err) {
      setFamilyError(extractApiErrorMessage(err));
    } finally {
      setUnlocking(false);
    }
  };

  const handleSelectProfile = async (profile: MemberProfileCard) => {
    if (profile.status !== 'ACTIVE') {
      navigation.navigate('PasswordLogin', { profile });
      return;
    }
    if (verifiedFamilyPin && /^\d{4}$/.test(verifiedFamilyPin)) {
      try {
        setSigningInMember(true);
        await loginWithFamilyPin(profile.id, verifiedFamilyPin);
        return;
      } catch {
        setVerifiedFamilyPin('');
      } finally {
        setSigningInMember(false);
      }
    }
    setPendingProfile(profile);
    setModalFamilyPin('');
    setModalError(null);
  };

  const handleConfirmMemberFamilyPin = async () => {
    if (!pendingProfile) return;
    if (!/^\d{4}$/.test(modalFamilyPin.trim())) {
      setModalError('Enter the 4-digit Family PIN');
      return;
    }
    try {
      setSigningInMember(true);
      setModalError(null);
      await loginWithFamilyPin(pendingProfile.id, modalFamilyPin.trim());
      setPendingProfile(null);
    } catch (err) {
      setModalError(extractApiErrorMessage(err));
    } finally {
      setSigningInMember(false);
    }
  };

  const handleAdminLogin = async () => {
    if (!adminEmail.trim() || !adminPassword) {
      setAdminError('Please enter email and password');
      return;
    }
    try {
      setSigningInAdmin(true);
      setAdminError(null);
      await loginWithPassword({ email: adminEmail.trim(), password: adminPassword });
    } catch (err) {
      setAdminError(extractApiErrorMessage(err));
    } finally {
      setSigningInAdmin(false);
    }
  };

  return (
    <View style={styles.screen}>
      <HeaderBar title={t('appName')} subtitle={t('appSubtitle')} />

      <View style={styles.tabBar}>
        <TouchableOpacity
          style={[styles.tabBtn, authTab === 'FAMILY' && styles.tabBtnActive]}
          onPress={() => setAuthTab('FAMILY')}
        >
          <Text style={[styles.tabText, authTab === 'FAMILY' && styles.tabTextActive]}>
            Family Login
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tabBtn, authTab === 'REGISTER' && styles.tabBtnActive]}
          onPress={() => setAuthTab('REGISTER')}
        >
          <Text style={[styles.tabText, authTab === 'REGISTER' && styles.tabTextActive]}>
            Register
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tabBtn, authTab === 'ADMIN' && styles.tabBtnActive]}
          onPress={() => setAuthTab('ADMIN')}
        >
          <Text style={[styles.tabText, authTab === 'ADMIN' && styles.tabTextActive]}>
            Admin
          </Text>
        </TouchableOpacity>
      </View>

      {authTab === 'REGISTER' ? (
        <ScrollView contentContainerStyle={styles.registerPane}>
          <Text style={styles.heading}>Register Family or Member</Text>
          <Text style={styles.hint}>
            Create a new family with a shared 4-digit Family PIN, or join an existing family using
            your Family Name and Family PIN.
          </Text>

          <TouchableOpacity
            style={styles.regChoiceCard}
            onPress={() => navigation.navigate('RegisterFamily')}
          >
            <View style={[styles.regIconBox, { backgroundColor: COLORS.primaryLight }]}>
              <MaterialCommunityIcons name="home-plus" size={32} color={COLORS.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.regChoiceTitle}>Register New Family</Text>
              <Text style={styles.regChoiceSub}>
                Set your Family Name, 4-digit Family PIN, and register your first member account
              </Text>
            </View>
            <MaterialCommunityIcons name="chevron-right" size={26} color={COLORS.textMuted} />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.regChoiceCard}
            onPress={() => navigation.navigate('RegisterMember')}
          >
            <View style={[styles.regIconBox, { backgroundColor: '#E0F2FE' }]}>
              <MaterialCommunityIcons name="account-plus" size={32} color="#0284C7" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.regChoiceTitle}>Register Family Member</Text>
              <Text style={styles.regChoiceSub}>
                Join your registered family using Family Name & 4-digit Family PIN
              </Text>
            </View>
            <MaterialCommunityIcons name="chevron-right" size={26} color={COLORS.textMuted} />
          </TouchableOpacity>
        </ScrollView>
      ) : authTab === 'ADMIN' ? (
        <ScrollView contentContainerStyle={styles.registerPane} keyboardShouldPersistTaps="handled">
          <View style={styles.loginBox}>
            <Text style={styles.loginTitle}>Administrator Sign In</Text>
            <Text style={styles.hintLeft}>
              Project administrators sign in directly with email and password.
            </Text>
            <TextInput
              style={styles.input}
              value={adminEmail}
              onChangeText={setAdminEmail}
              autoCapitalize="none"
              keyboardType="email-address"
              placeholder="Admin email"
              placeholderTextColor={COLORS.textMuted}
            />
            <View style={styles.passwordWrap}>
              <TextInput
                style={styles.passwordInput}
                value={adminPassword}
                onChangeText={setAdminPassword}
                secureTextEntry={!showAdminPassword}
                placeholder="Password"
                placeholderTextColor={COLORS.textMuted}
              />
              <TouchableOpacity
                onPress={() => setShowAdminPassword((s) => !s)}
                style={{ padding: 8 }}
              >
                <MaterialCommunityIcons
                  name={showAdminPassword ? 'eye-off' : 'eye'}
                  size={22}
                  color={COLORS.textSecondary}
                />
              </TouchableOpacity>
            </View>
            {adminError ? <Text style={styles.errorText}>{adminError}</Text> : null}
            <AccessibleButton
              title={t('signIn')}
              icon="shield-account"
              loading={signingInAdmin}
              onPress={handleAdminLogin}
            />
          </View>
        </ScrollView>
      ) : !unlockedFamily ? (
        <ScrollView contentContainerStyle={styles.registerPane} keyboardShouldPersistTaps="handled">
          <View style={styles.loginBox}>
            <MaterialCommunityIcons
              name="home-lock"
              size={44}
              color={COLORS.primary}
              style={{ alignSelf: 'center' }}
            />
            <Text style={[styles.loginTitle, { textAlign: 'center' }]}>
              Enter Family Credentials
            </Text>
            <Text style={styles.hint}>
              Enter your Family Name and 4-digit Family PIN once. It stays unlocked until you log
              out.
            </Text>

            <Text style={styles.fieldLabel}>Family Name</Text>
            <TextInput
              style={styles.input}
              value={familyName}
              onChangeText={setFamilyName}
              placeholder="e.g. Shah Family"
              placeholderTextColor={COLORS.textMuted}
            />

            <Text style={styles.fieldLabel}>4-Digit Family PIN</Text>
            <TextInput
              style={styles.input}
              value={familyPin}
              onChangeText={setFamilyPin}
              keyboardType="number-pad"
              maxLength={4}
              secureTextEntry
              placeholder="••••"
              placeholderTextColor={COLORS.textMuted}
            />

            {familyError ? <Text style={styles.errorText}>{familyError}</Text> : null}

            <AccessibleButton
              title="Unlock Family"
              icon="lock-open-check"
              loading={unlocking}
              onPress={handleUnlockFamily}
            />
          </View>
        </ScrollView>
      ) : (
        <FlatList
          data={profiles ?? []}
          keyExtractor={(item) => String(item.id)}
          numColumns={2}
          columnWrapperStyle={styles.row}
          contentContainerStyle={styles.listContent}
          ListHeaderComponent={
            <View>
              <View style={styles.unlockedBanner}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.unlockedName}>{unlockedFamily.name}</Text>
                  <Text style={styles.unlockedHint}>{t('selectProfileHint')}</Text>
                </View>
                <TouchableOpacity
                  onPress={() => {
                    setVerifiedFamilyPin('');
                    lockFamily();
                  }}
                  style={styles.switchFamBtn}
                >
                  <Text style={styles.switchFamText}>Switch Family</Text>
                </TouchableOpacity>
              </View>
              {isLoading ? <LoadingState /> : null}
              {error ? (
                <ErrorState message={extractApiErrorMessage(error)} onRetry={refetch} />
              ) : null}
            </View>
          }
          ListEmptyComponent={
            !isLoading && !error ? (
              <EmptyState
                title="No family members yet"
                subtitle="Register a family member for this family to see name tiles."
                actionLabel="Register Family Member"
                onAction={() => navigation.navigate('RegisterMember')}
              />
            ) : null
          }
          renderItem={({ item }) => (
            <TouchableOpacity
              style={[styles.card, item.status !== 'ACTIVE' && styles.cardInactive]}
              onPress={() => handleSelectProfile(item)}
              accessibilityRole="button"
              accessibilityLabel={`Select ${item.displayName}`}
            >
              <View style={[styles.avatar, { backgroundColor: item.avatarColor || COLORS.primary }]}>
                <Text style={styles.avatarText}>{getInitials(item.displayName)}</Text>
              </View>
              <Text style={styles.name} numberOfLines={1}>
                {item.displayName}
              </Text>
              <Text style={styles.role}>{item.fullName}</Text>
              <View
                style={[
                  styles.statusBadge,
                  {
                    backgroundColor:
                      item.status === 'ACTIVE' ? COLORS.successLight : COLORS.errorLight,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.statusText,
                    { color: item.status === 'ACTIVE' ? COLORS.success : COLORS.error },
                  ]}
                >
                  {item.status}
                </Text>
              </View>
            </TouchableOpacity>
          )}
        />
      )}

      <Modal
        visible={Boolean(pendingProfile)}
        transparent
        animationType="fade"
        onRequestClose={() => setPendingProfile(null)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalBox}>
            <Text style={styles.loginTitle}>Sign in as {pendingProfile?.displayName}</Text>
            <Text style={styles.hintLeft}>
              Enter the shared 4-digit Family PIN for {unlockedFamily?.name}.
            </Text>
            <TextInput
              style={styles.input}
              value={modalFamilyPin}
              onChangeText={setModalFamilyPin}
              keyboardType="number-pad"
              maxLength={4}
              secureTextEntry
              placeholder="4-digit Family PIN"
              placeholderTextColor={COLORS.textMuted}
            />
            {modalError ? <Text style={styles.errorText}>{modalError}</Text> : null}
            <View style={{ marginTop: 12, gap: 10 }}>
              <AccessibleButton
                title="Sign In with Family PIN"
                icon="login"
                loading={signingInMember}
                onPress={handleConfirmMemberFamilyPin}
              />
              <AccessibleButton
                title="Sign In with Email & Password"
                variant="outline"
                onPress={() => {
                  const prof = pendingProfile;
                  setPendingProfile(null);
                  if (prof) navigation.navigate('PasswordLogin', { profile: prof });
                }}
              />
              <TouchableOpacity
                onPress={() => setPendingProfile(null)}
                style={{ alignSelf: 'center', padding: 6 }}
              >
                <Text style={{ color: COLORS.textSecondary, fontWeight: '700' }}>Cancel</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.background },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: COLORS.surface,
    padding: 6,
    margin: SPACING.md,
    marginBottom: 4,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 6,
  },
  tabBtn: {
    flex: 1,
    minHeight: 44,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabBtnActive: { backgroundColor: COLORS.primary },
  tabText: { fontSize: 14, fontWeight: '700', color: COLORS.textSecondary },
  tabTextActive: { color: '#FFFFFF' },
  registerPane: { padding: SPACING.md, gap: 14 },
  heading: { ...TYPOGRAPHY.h1 },
  regChoiceCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: SPACING.md,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  regIconBox: {
    width: 56,
    height: 56,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  regChoiceTitle: { ...TYPOGRAPHY.h3 },
  regChoiceSub: { fontSize: 13, color: COLORS.textSecondary, marginTop: 3 },
  loginBox: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 10,
  },
  loginTitle: { ...TYPOGRAPHY.h2 },
  fieldLabel: { fontSize: 14, fontWeight: '700', color: COLORS.textPrimary, marginTop: 4 },
  input: {
    backgroundColor: COLORS.background,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    borderRadius: 10,
    paddingHorizontal: 14,
    minHeight: 50,
    fontSize: 16,
    color: COLORS.textPrimary,
  },
  passwordWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.background,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    borderRadius: 10,
    paddingLeft: 14,
    paddingRight: 6,
    minHeight: 50,
  },
  passwordInput: { flex: 1, fontSize: 16, color: COLORS.textPrimary },
  errorText: { color: COLORS.error, fontWeight: '700', fontSize: 13 },
  hint: { ...TYPOGRAPHY.body, color: COLORS.textSecondary, textAlign: 'center', marginTop: 2 },
  hintLeft: { ...TYPOGRAPHY.body, color: COLORS.textSecondary },
  unlockedBanner: {
    backgroundColor: COLORS.primaryLight,
    borderRadius: 14,
    padding: SPACING.md,
    marginBottom: SPACING.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  unlockedName: { ...TYPOGRAPHY.h2, color: COLORS.secondary },
  unlockedHint: { fontSize: 13, color: COLORS.textSecondary, marginTop: 2 },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
    justifyContent: 'center',
    padding: SPACING.md,
  },
  modalBox: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: SPACING.md,
    gap: 8,
  },
  switchFamBtn: {
    backgroundColor: COLORS.secondary,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
  },
  switchFamText: { color: '#FFFFFF', fontWeight: '700', fontSize: 12 },
  listContent: { padding: SPACING.md, paddingBottom: 32 },
  row: { gap: 12, marginBottom: 12 },
  card: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: SPACING.md,
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: COLORS.border,
    minHeight: 168,
    justifyContent: 'center',
  },
  cardInactive: { opacity: 0.65 },
  avatar: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  avatarText: { fontSize: 22, fontWeight: '800', color: '#FFFFFF' },
  name: { fontSize: 18, fontWeight: '700', color: COLORS.textPrimary },
  role: { fontSize: 12, color: COLORS.textSecondary, marginTop: 2 },
  statusBadge: { marginTop: 8, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  statusText: { fontSize: 11, fontWeight: '700' },
});
