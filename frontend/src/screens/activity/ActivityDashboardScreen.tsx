import React, { useState } from 'react';
import { FlatList, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { adminApi } from '../../services/api.service';
import { extractApiErrorMessage } from '../../services/apiClient';
import { COLORS, SPACING, TYPOGRAPHY } from '../../theme/theme';
import { formatDateTime } from '../../utils/formatters';
import { HeaderBar } from '../../components/navigation/HeaderBar';
import { DropdownOption, DropdownPicker } from '../../components/common/DropdownPicker';
import { EmptyState, ErrorState, LoadingState } from '../../components/common/StateComponents';
import { RootStackParamList } from '../../navigation/types';

type Nav = NativeStackNavigationProp<RootStackParamList>;

const MODULE_OPTIONS: DropdownOption[] = [
  { value: '', label: 'All Modules' },
  { value: 'AUTH', label: 'Authentication & Logins' },
  { value: 'HOME_EXPENSES', label: 'Home Expenses' },
  { value: 'PERSONAL_EXPENSES', label: 'Personal Expenses' },
  { value: 'SALARIES', label: 'Salaries & Credits' },
  { value: 'PAYMENT_SOURCES', label: 'UPI / Bank Accounts' },
  { value: 'DEBTS', label: 'Debt Management' },
  { value: 'CASH', label: 'Cash & Transfers' },
  { value: 'MEMBERS', label: 'Family Members' },
  { value: 'REPORTS', label: 'Reports & Exports' },
  { value: 'CATEGORIES', label: 'Categories' },
  { value: 'SETTINGS', label: 'Settings' },
];

export function ActivityDashboardScreen() {
  const navigation = useNavigation<Nav>();
  const [moduleFilter, setModuleFilter] = useState('');
  const [householdFilter, setHouseholdFilter] = useState<string>('');

  const dashQuery = useQuery({
    queryKey: ['admin-system-dashboard'],
    queryFn: adminApi.getDashboard,
  });

  const logsQuery = useQuery({
    queryKey: ['activity-logs', moduleFilter, householdFilter],
    queryFn: () =>
      adminApi.listActivityLogs({
        module: moduleFilter || undefined,
        householdId: householdFilter ? Number(householdFilter) : undefined,
        limit: 80,
      }),
  });

  const monitorQuery = useQuery({
    queryKey: ['member-activity-monitoring'],
    queryFn: adminApi.getMemberActivity,
  });

  const familyOptions: DropdownOption[] = [
    { value: '', label: 'All Families' },
    ...((dashQuery.data?.families ?? []) as Array<{ id: number; name: string }>).map((f) => ({
      value: String(f.id),
      label: f.name,
    })),
  ];

  return (
    <View style={styles.screen}>
      <HeaderBar
        title="User Activity Tracker"
        subtitle="Global platform logs across all users"
        onBack={navigation.canGoBack() ? () => navigation.goBack() : undefined}
      />

      <View style={styles.filterBar}>
        <View style={{ flex: 1 }}>
          <DropdownPicker
            label="Filter by Family"
            options={familyOptions}
            selectedValue={householdFilter}
            searchable={false}
            onSelect={(val) => setHouseholdFilter(val ?? '')}
          />
        </View>
        <View style={{ flex: 1 }}>
          <DropdownPicker
            label="Filter by Module"
            options={MODULE_OPTIONS}
            selectedValue={moduleFilter}
            searchable={false}
            onSelect={(val) => setModuleFilter(val ?? '')}
          />
        </View>
      </View>

      {logsQuery.isLoading ? (
        <LoadingState />
      ) : logsQuery.error ? (
        <ErrorState message={extractApiErrorMessage(logsQuery.error)} onRetry={logsQuery.refetch} />
      ) : (
        <FlatList
          data={logsQuery.data?.data ?? []}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={{ padding: SPACING.md }}
          onRefresh={logsQuery.refetch}
          refreshing={logsQuery.isRefetching}
          ListHeaderComponent={
            (monitorQuery.data ?? []).length > 0 ? (
              <View style={styles.monitorCard}>
                <Text style={styles.monitorTitle}>Per-User Activity Summary</Text>
                {(monitorQuery.data ?? []).map(
                  (m: {
                    memberId: number;
                    householdName: string;
                    displayName: string;
                    fullName: string;
                    totalActions: number;
                    lastActionType: string | null;
                  }) => (
                    <View key={m.memberId} style={styles.monitorRow}>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.monitorName}>
                          {m.fullName} ({m.householdName})
                        </Text>
                        <Text style={styles.monitorSub}>
                          Last: {m.lastActionType ?? 'No actions yet'}
                        </Text>
                      </View>
                      <Text style={styles.monitorStats}>{m.totalActions} actions</Text>
                    </View>
                  ),
                )}
              </View>
            ) : null
          }
          ListEmptyComponent={<EmptyState title="No audit logs recorded yet" />}
          renderItem={({ item }) => (
            <TouchableOpacity
              style={styles.logCard}
              onPress={() => navigation.navigate('ActivityLogDetail', { id: item.id })}
            >
              <View style={styles.logTop}>
                <Text style={styles.action}>{item.actionType}</Text>
                <Text
                  style={[
                    styles.status,
                    { color: item.status === 'SUCCESS' ? COLORS.success : COLORS.error },
                  ]}
                >
                  {item.status}
                </Text>
              </View>
              <Text style={styles.meta}>
                Family: {item.household?.name ?? 'System'} • Module: {item.module}
              </Text>
              <Text style={styles.meta}>
                User: {item.actor?.fullName ?? item.actor?.displayName ?? 'System'}
                {item.accountOwner && item.accountOwner.id !== item.actor?.id
                  ? ` (On behalf of: ${item.accountOwner.displayName})`
                  : ''}
              </Text>
              <Text style={styles.time}>{formatDateTime(item.createdAt)}</Text>
            </TouchableOpacity>
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.background },
  filterBar: {
    backgroundColor: COLORS.surface,
    paddingHorizontal: SPACING.md,
    paddingBottom: SPACING.sm,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    flexDirection: 'row',
    gap: 10,
  },
  monitorCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: SPACING.md,
    marginBottom: SPACING.md,
  },
  monitorTitle: { ...TYPOGRAPHY.h3, marginBottom: 8 },
  monitorRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 6,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  monitorName: { fontWeight: '700', color: COLORS.textPrimary },
  monitorSub: { fontSize: 11, color: COLORS.textMuted },
  monitorStats: { fontSize: 12, color: COLORS.primary, fontWeight: '700' },
  logCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 14,
    marginBottom: 8,
  },
  logTop: { flexDirection: 'row', justifyContent: 'space-between' },
  action: { fontSize: 14, fontWeight: '800', color: COLORS.secondary },
  status: { fontSize: 12, fontWeight: '800' },
  meta: { fontSize: 12, color: COLORS.textSecondary, marginTop: 3 },
  time: { fontSize: 11, color: COLORS.textMuted, marginTop: 2 },
});
