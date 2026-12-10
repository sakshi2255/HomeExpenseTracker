import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { adminApi } from '../../services/api.service';
import { extractApiErrorMessage } from '../../services/apiClient';
import { COLORS, SPACING, TYPOGRAPHY } from '../../theme/theme';
import { formatDateTime } from '../../utils/formatters';
import { HeaderBar } from '../../components/navigation/HeaderBar';
import { ErrorState, LoadingState } from '../../components/common/StateComponents';
import { RootStackParamList } from '../../navigation/types';

type Props = NativeStackScreenProps<RootStackParamList, 'ActivityLogDetail'>;

export function ActivityLogDetailScreen({ route, navigation }: Props) {
  const { id } = route.params;
  const query = useQuery({
    queryKey: ['activity-log', id],
    queryFn: () => adminApi.getActivityLogById(id),
  });

  const log = query.data;

  return (
    <View style={styles.screen}>
      <HeaderBar title="Audit Log Details" onBack={() => navigation.goBack()} />
      {query.isLoading ? (
        <LoadingState />
      ) : query.error || !log ? (
        <ErrorState message={extractApiErrorMessage(query.error)} onRetry={query.refetch} />
      ) : (
        <ScrollView contentContainerStyle={styles.content}>
          <View style={styles.card}>
            <Text style={styles.action}>{log.actionType}</Text>
            <Text style={styles.meta}>Module: {log.module}</Text>
            <Text style={styles.meta}>Status: {log.status}</Text>
            <Text style={styles.meta}>Actor: {log.actor?.fullName ?? 'System'}</Text>
            <Text style={styles.meta}>Account Owner: {log.accountOwner?.fullName ?? 'N/A'}</Text>
            <Text style={styles.meta}>Affected Record ID: {log.affectedRecordId ?? 'N/A'}</Text>
            <Text style={styles.meta}>Timestamp: {formatDateTime(log.createdAt)}</Text>
          </View>

          {log.previousValues ? (
            <View style={styles.jsonCard}>
              <Text style={styles.jsonTitle}>Previous Values</Text>
              <Text style={styles.jsonText}>{JSON.stringify(log.previousValues, null, 2)}</Text>
            </View>
          ) : null}

          {log.newValues ? (
            <View style={styles.jsonCard}>
              <Text style={styles.jsonTitle}>New Values</Text>
              <Text style={styles.jsonText}>{JSON.stringify(log.newValues, null, 2)}</Text>
            </View>
          ) : null}

          {log.metadata ? (
            <View style={styles.jsonCard}>
              <Text style={styles.jsonTitle}>Metadata</Text>
              <Text style={styles.jsonText}>{JSON.stringify(log.metadata, null, 2)}</Text>
            </View>
          ) : null}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.background },
  content: { padding: SPACING.md, paddingBottom: 40 },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: SPACING.md,
    gap: 6,
  },
  action: { ...TYPOGRAPHY.h2, color: COLORS.primary },
  meta: { ...TYPOGRAPHY.body },
  jsonCard: {
    backgroundColor: COLORS.secondary,
    borderRadius: 12,
    padding: SPACING.md,
    marginBottom: SPACING.md,
  },
  jsonTitle: { color: '#5EEAD4', fontWeight: '700', marginBottom: 6 },
  jsonText: { color: '#F8FAFC', fontFamily: 'monospace', fontSize: 12 },
});
