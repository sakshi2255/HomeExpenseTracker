import React, { useState } from 'react';
import { FlatList, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { adminApi } from '../../services/api.service';
import { extractApiErrorMessage } from '../../services/apiClient';
import { COLORS, SPACING, TYPOGRAPHY } from '../../theme/theme';
import { formatDateTime } from '../../utils/formatters';
import { HeaderBar } from '../../components/navigation/HeaderBar';
import { EmptyState, ErrorState, LoadingState } from '../../components/common/StateComponents';
import { RootStackParamList } from '../../navigation/types';

type Props = NativeStackScreenProps<RootStackParamList, 'ActivityDashboard'>;

const MODULES = ['', 'AUTH', 'HOME_EXPENSES', 'PERSONAL_EXPENSES', 'DEBTS', 'CASH', 'MEMBERS', 'SETTINGS'];

export function ActivityDashboardScreen({ navigation }: Props) {
  const [moduleFilter, setModuleFilter] = useState('');

  const logsQuery = useQuery({
    queryKey: ['activity-logs', moduleFilter],
    queryFn: () => adminApi.listActivityLogs({ module: moduleFilter || undefined, limit: 50 }),
  });

  const monitorQuery = useQuery({
    queryKey: ['member-activity-monitoring'],
    queryFn: adminApi.getMemberActivity,
  });

  return (
    <View style={styles.screen}>
      <HeaderBar title="Activity & Audit Logs" onBack={() => navigation.goBack()} />

      <View style={styles.filterBar}>
        <FlatList
          horizontal
          showsHorizontalScrollIndicator={false}
          data={MODULES}
          keyExtractor={(m) => m || 'ALL'}
          contentContainerStyle={{ gap: 8 }}
          renderItem={({ item }) => (
            <TouchableOpacity
              style={[styles.chip, moduleFilter === item && styles.chipActive]}
              onPress={() => setModuleFilter(item)}
            >
              <Text style={[styles.chipText, moduleFilter === item && { color: '#FFFFFF' }]}>
                {item || 'ALL'}
              </Text>
            </TouchableOpacity>
          )}
        />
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
          ListHeaderComponent={
            (monitorQuery.data ?? []).length > 0 ? (
              <View style={styles.monitorCard}>
                <Text style={styles.monitorTitle}>Member Activity Overview</Text>
                {(monitorQuery.data ?? []).map(
                  (m: {
                    memberId: number;
                    displayName: string;
                    transactionsAdded: number;
                    editsCount: number;
                    deletionsCount: number;
                    monthlySubmissionStatus: string;
                  }) => (
                    <View key={m.memberId} style={styles.monitorRow}>
                      <Text style={styles.monitorName}>{m.displayName}</Text>
                      <Text style={styles.monitorStats}>
                        +{m.transactionsAdded} • Edit {m.editsCount} • Del {m.deletionsCount} •{' '}
                        {m.monthlySubmissionStatus}
                      </Text>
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
                Module: {item.module} • Actor: {item.actor?.displayName ?? 'System'}
                {item.accountOwner && item.accountOwner.id !== item.actor?.id
                  ? ` (Owner: ${item.accountOwner.displayName})`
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
    padding: 10,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: COLORS.surfaceVariant,
  },
  chipActive: { backgroundColor: COLORS.primary },
  chipText: { fontSize: 12, fontWeight: '700', color: COLORS.textSecondary },
  monitorCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: SPACING.md,
  },
  monitorTitle: { ...TYPOGRAPHY.h3, marginBottom: 8 },
  monitorRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.surfaceVariant,
  },
  monitorName: { fontWeight: '700', color: COLORS.textPrimary },
  monitorStats: { fontSize: 12, color: COLORS.textSecondary },
  logCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 8,
  },
  logTop: { flexDirection: 'row', justifyContent: 'space-between' },
  action: { fontSize: 15, fontWeight: '800', color: COLORS.secondary },
  status: { fontSize: 12, fontWeight: '800' },
  meta: { fontSize: 13, color: COLORS.textSecondary, marginTop: 4 },
  time: { fontSize: 11, color: COLORS.textMuted, marginTop: 4 },
});
