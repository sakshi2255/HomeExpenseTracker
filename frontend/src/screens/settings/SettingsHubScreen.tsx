import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { COLORS, SPACING, TYPOGRAPHY } from '../../theme/theme';
import { HeaderBar } from '../../components/navigation/HeaderBar';
import { AssistedBanner } from '../../components/common/StateComponents';
import { ConfirmModal } from '../../components/modals/ConfirmModal';
import { RootStackParamList } from '../../navigation/types';

type Nav = NativeStackNavigationProp<RootStackParamList>;

export function SettingsHubScreen() {
  const { user, isAdmin, logout } = useAuth();
  const { t, language, setLanguage } = useLanguage();
  const navigation = useNavigation<Nav>();
  const [confirmLogout, setConfirmLogout] = useState(false);

  const memberItems = [
    { title: 'Profile Settings', icon: 'account-cog', route: 'ProfileSettings' as const },
    { title: t('resetPin'), icon: 'lock-reset', route: 'PinReset' as const },
    { title: t('assistedAccess'), icon: 'account-switch', route: 'AssistedAccess' as const },
    { title: t('categories'), icon: 'shape', route: 'CategoriesList' as const },
    { title: t('cashManagement'), icon: 'cash-multiple', route: 'CashManagement' as const },
    { title: t('paymentSources'), icon: 'credit-card-multiple', route: 'PaymentSourcesList' as const },
    { title: t('monthlySubmissions'), icon: 'calendar-check', route: 'MonthlySubmissions' as const },
    { title: t('reports'), icon: 'chart-bar', route: 'Reports' as const },
    { title: 'Passbook & Export', icon: 'table-large', route: 'Passbook' as const },
    { title: t('notifications'), icon: 'bell-outline', route: 'Notifications' as const },
  ];

  const adminItems = [
    { title: t('adminPanel'), icon: 'shield-account', route: 'AdminDashboard' as const },
    { title: t('members'), icon: 'account-group', route: 'MembersList' as const },
    { title: t('activityLogs'), icon: 'history', route: 'ActivityDashboard' as const },
    { title: 'Application & Privacy Settings', icon: 'cog', route: 'AppSettings' as const },
    { title: t('backupRestore'), icon: 'database-export', route: 'BackupRestore' as const },
  ];

  return (
    <View style={styles.screen}>
      <HeaderBar title={t('settings')} subtitle={user?.fullName} />
      <AssistedBanner />
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.langCard}>
          <Text style={styles.langLabel}>{t('language')}</Text>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <TouchableOpacity
              style={[styles.langBtn, language === 'en' && styles.langBtnActive]}
              onPress={() => setLanguage('en')}
            >
              <Text style={[styles.langText, language === 'en' && { color: '#FFFFFF' }]}>
                English
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.langBtn, language === 'gu' && styles.langBtnActive]}
              onPress={() => setLanguage('gu')}
            >
              <Text style={[styles.langText, language === 'gu' && { color: '#FFFFFF' }]}>
                ગુજરાતી
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        <Text style={styles.sectionTitle}>Household & Account</Text>
        {memberItems.map((item) => (
          <TouchableOpacity
            key={item.title}
            style={styles.row}
            onPress={() => navigation.navigate(item.route as never)}
          >
            <MaterialCommunityIcons
              name={item.icon as keyof typeof MaterialCommunityIcons.glyphMap}
              size={24}
              color={COLORS.primary}
            />
            <Text style={styles.rowTitle}>{item.title}</Text>
            <MaterialCommunityIcons name="chevron-right" size={24} color={COLORS.textMuted} />
          </TouchableOpacity>
        ))}

        {isAdmin ? (
          <>
            <Text style={styles.sectionTitle}>Administration</Text>
            {adminItems.map((item) => (
              <TouchableOpacity
                key={item.title}
                style={styles.row}
                onPress={() => navigation.navigate(item.route as never)}
              >
                <MaterialCommunityIcons
                  name={item.icon as keyof typeof MaterialCommunityIcons.glyphMap}
                  size={24}
                  color={COLORS.secondary}
                />
                <Text style={styles.rowTitle}>{item.title}</Text>
                <MaterialCommunityIcons name="chevron-right" size={24} color={COLORS.textMuted} />
              </TouchableOpacity>
            ))}
          </>
        ) : null}

        <TouchableOpacity style={styles.logoutBtn} onPress={() => setConfirmLogout(true)}>
          <MaterialCommunityIcons name="logout" size={24} color={COLORS.error} />
          <Text style={styles.logoutText}>{t('logout')}</Text>
        </TouchableOpacity>
      </ScrollView>

      <ConfirmModal
        visible={confirmLogout}
        title={t('logout')}
        message="Are you sure you want to sign out of this household session?"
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
  langCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: SPACING.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  langLabel: { ...TYPOGRAPHY.bodyLarge, fontWeight: '700' },
  langBtn: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  langBtnActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  langText: { fontWeight: '700', color: COLORS.textPrimary },
  sectionTitle: { ...TYPOGRAPHY.h3, marginTop: SPACING.sm, marginBottom: SPACING.sm },
  row: {
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 56,
  },
  rowTitle: { flex: 1, fontSize: 16, fontWeight: '600', color: COLORS.textPrimary },
  logoutBtn: {
    marginTop: SPACING.lg,
    backgroundColor: COLORS.errorLight,
    borderRadius: 12,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  logoutText: { color: COLORS.error, fontSize: 17, fontWeight: '800' },
});
