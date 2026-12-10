import React, { useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { reportsApi } from '../../services/api.service';
import { extractApiErrorMessage } from '../../services/apiClient';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { COLORS, SPACING, TYPOGRAPHY } from '../../theme/theme';
import { formatINR, formatShortDate } from '../../utils/formatters';
import { HeaderBar } from '../../components/navigation/HeaderBar';
import {
  AccessibleButton,
  AssistedBanner,
  ErrorState,
  LoadingState,
} from '../../components/common/StateComponents';
import { SummaryMetricCard } from '../../components/cards/SummaryCards';
import { RootStackParamList } from '../../navigation/types';

type Nav = NativeStackNavigationProp<RootStackParamList>;

const PRESETS = [
  { key: 'today', labelKey: 'today' as const },
  { key: 'this_week', labelKey: 'thisWeek' as const },
  { key: 'this_month', labelKey: 'thisMonth' as const },
  { key: 'previous_month', labelKey: 'previousMonth' as const },
];

export function MemberDashboardScreen() {
  const { user, accountOwner, isAdmin } = useAuth();
  const { t } = useLanguage();
  const navigation = useNavigation<Nav>();
  const [preset, setPreset] = useState('this_month');

  const { data, isLoading, error, refetch, isRefetching } = useQuery({
    queryKey: ['dashboard', preset, accountOwner?.id],
    queryFn: () => reportsApi.getDashboard({ preset }),
  });

  return (
    <View style={styles.screen}>
      <HeaderBar
        title={`${t('dashboard')}`}
        subtitle={`${accountOwner?.displayName ?? user?.displayName} • ${user?.householdName ?? ''}`}
        rightAction={
          <TouchableOpacity
            onPress={() => navigation.navigate('Notifications')}
            style={{ padding: 6 }}
            accessibilityLabel="Notifications"
          >
            <MaterialCommunityIcons name="bell-outline" size={24} color="#FFFFFF" />
          </TouchableOpacity>
        }
      />
      <AssistedBanner />

      <View style={styles.filterRow}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterScroll}>
          {PRESETS.map((p) => {
            const active = preset === p.key;
            return (
              <TouchableOpacity
                key={p.key}
                style={[styles.presetChip, active && styles.presetChipActive]}
                onPress={() => setPreset(p.key)}
              >
                <Text style={[styles.presetText, active && styles.presetTextActive]}>
                  {t(p.labelKey)}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {isLoading ? (
        <LoadingState />
      ) : error ? (
        <ErrorState message={extractApiErrorMessage(error)} onRetry={refetch} />
      ) : (
        <ScrollView
          contentContainerStyle={styles.content}
          refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={refetch} />}
        >
          <View style={styles.quickActionRow}>
            <View style={{ flex: 1 }}>
              <AccessibleButton
                title={t('quickAddExpense')}
                icon="plus-circle"
                onPress={() => navigation.navigate('AddHomeExpense', {})}
              />
            </View>
          </View>

          <View style={styles.grid}>
            <SummaryMetricCard
              title={t('householdSpend')}
              value={formatINR(data?.summary?.householdTotal)}
              subtitle={`${data?.summary?.householdCount ?? 0} entries`}
              icon="home-analytics"
              accentColor={COLORS.primary}
              onPress={() => navigation.navigate('HomeExpensesList')}
            />
            <SummaryMetricCard
              title={t('personalSpend')}
              value={formatINR(data?.summary?.personalTotal)}
              icon="account-cash"
              accentColor="#7C3AED"
              onPress={() => navigation.navigate('PersonalExpensesList')}
            />
            {data?.summary?.cashBalance !== null ? (
              <SummaryMetricCard
                title={t('cashBalance')}
                value={formatINR(data?.summary?.cashBalance)}
                icon="cash-multiple"
                accentColor={COLORS.success}
                onPress={() => navigation.navigate('CashManagement')}
              />
            ) : null}
            <SummaryMetricCard
              title={t('outstandingDebt')}
              value={formatINR(
                (data?.summary?.outstandingLent ?? 0) - (data?.summary?.outstandingBorrowed ?? 0),
              )}
              subtitle={`Lent ${formatINR(data?.summary?.outstandingLent)} • Borrowed ${formatINR(data?.summary?.outstandingBorrowed)}`}
              icon="handshake"
              accentColor={COLORS.warning}
              onPress={() => navigation.navigate('DebtOverview')}
            />
          </View>

          <View style={styles.shortcutRow}>
            <TouchableOpacity
              style={styles.shortcutBtn}
              onPress={() => navigation.navigate('Passbook')}
            >
              <MaterialCommunityIcons name="table-large" size={24} color={COLORS.primary} />
              <Text style={styles.shortcutText}>Passbook</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.shortcutBtn}
              onPress={() => navigation.navigate('AssistedAccess')}
            >
              <MaterialCommunityIcons name="account-switch" size={24} color={COLORS.primary} />
              <Text style={styles.shortcutText}>{t('assistedAccess')}</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.shortcutBtn}
              onPress={() => navigation.navigate('MonthlySubmissions')}
            >
              <MaterialCommunityIcons name="calendar-check" size={24} color={COLORS.primary} />
              <Text style={styles.shortcutText}>{t('monthlySubmissions')}</Text>
            </TouchableOpacity>
            {isAdmin ? (
              <TouchableOpacity
                style={styles.shortcutBtn}
                onPress={() => navigation.navigate('AdminDashboard')}
              >
                <MaterialCommunityIcons name="shield-account" size={24} color={COLORS.secondary} />
                <Text style={styles.shortcutText}>{t('adminPanel')}</Text>
              </TouchableOpacity>
            ) : null}
          </View>

          <Text style={styles.sectionTitle}>{t('recentTransactions')}</Text>
          {(data?.recentHomeExpenses ?? []).length === 0 ? (
            <View style={styles.emptyBox}>
              <Text style={styles.emptyText}>{t('noData')}</Text>
            </View>
          ) : (
            (data?.recentHomeExpenses ?? []).map(
              (item: {
                id: string;
                description: string;
                amount: number;
                expenseDate: string;
                paymentMethod: string;
                category?: { name: string };
                accountOwner?: { displayName: string };
              }) => (
                <TouchableOpacity
                  key={item.id}
                  style={styles.recentRow}
                  onPress={() => navigation.navigate('HomeExpenseDetail', { id: item.id })}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={styles.recentDesc}>{item.description}</Text>
                    <Text style={styles.recentMeta}>
                      {item.category?.name} • {formatShortDate(item.expenseDate)} •{' '}
                      {item.accountOwner?.displayName}
                    </Text>
                  </View>
                  <Text style={styles.recentAmt}>{formatINR(item.amount)}</Text>
                </TouchableOpacity>
              ),
            )
          )}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.background },
  filterRow: { backgroundColor: COLORS.surface, borderBottomWidth: 1, borderBottomColor: COLORS.border },
  filterScroll: { paddingHorizontal: SPACING.md, paddingVertical: 10, gap: 8 },
  presetChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: COLORS.surfaceVariant,
  },
  presetChipActive: { backgroundColor: COLORS.primary },
  presetText: { fontSize: 14, fontWeight: '600', color: COLORS.textSecondary },
  presetTextActive: { color: '#FFFFFF' },
  content: { padding: SPACING.md, paddingBottom: 32 },
  quickActionRow: { marginBottom: SPACING.md },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: SPACING.md },
  shortcutRow: { flexDirection: 'row', gap: 10, marginBottom: SPACING.md, flexWrap: 'wrap' },
  shortcutBtn: {
    flex: 1,
    minWidth: 105,
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 12,
    alignItems: 'center',
    gap: 6,
  },
  shortcutText: { fontSize: 13, fontWeight: '700', color: COLORS.textPrimary, textAlign: 'center' },
  sectionTitle: { ...TYPOGRAPHY.h3, marginBottom: SPACING.sm },
  recentRow: {
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 14,
    marginBottom: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  recentDesc: { fontSize: 16, fontWeight: '700', color: COLORS.textPrimary },
  recentMeta: { fontSize: 13, color: COLORS.textSecondary, marginTop: 2 },
  recentAmt: { fontSize: 16, fontWeight: '800', color: COLORS.secondary },
  emptyBox: {
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    padding: SPACING.lg,
    alignItems: 'center',
  },
  emptyText: { color: COLORS.textMuted, fontSize: 15 },
});
