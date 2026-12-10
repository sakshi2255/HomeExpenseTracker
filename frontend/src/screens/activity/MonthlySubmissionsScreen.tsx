import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { adminApi } from '../../services/api.service';
import { extractApiErrorMessage } from '../../services/apiClient';
import { COLORS, SPACING, TYPOGRAPHY } from '../../theme/theme';
import { HeaderBar } from '../../components/navigation/HeaderBar';
import {
  AccessibleButton,
  ErrorState,
  LoadingState,
} from '../../components/common/StateComponents';
import { RootStackParamList } from '../../navigation/types';
import { useLanguage } from '../../context/LanguageContext';

type Props = NativeStackScreenProps<RootStackParamList, 'MonthlySubmissions'>;

export function MonthlySubmissionsScreen({ navigation }: Props) {
  const { t } = useLanguage();
  const queryClient = useQueryClient();
  const now = new Date();
  const year = now.getUTCFullYear();
  const month = now.getUTCMonth() + 1;

  const query = useQuery({
    queryKey: ['monthly-submissions', year, month],
    queryFn: () => adminApi.getSubmissions({ year, month }),
  });

  const confirmMut = useMutation({
    mutationFn: (status: 'COMPLETED' | 'NO_EXPENSES') =>
      adminApi.confirmSubmission({ year, month, status }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['monthly-submissions'] });
      queryClient.invalidateQueries({ queryKey: ['admin-system-dashboard'] });
    },
  });

  return (
    <View style={styles.screen}>
      <HeaderBar
        title={t('monthlySubmissions')}
        subtitle={`Period: ${year}-${String(month).padStart(2, '0')}`}
        onBack={() => navigation.goBack()}
      />
      {query.isLoading ? (
        <LoadingState />
      ) : query.error ? (
        <ErrorState message={extractApiErrorMessage(query.error)} onRetry={query.refetch} />
      ) : (
        <ScrollView contentContainerStyle={styles.content}>
          <View style={styles.actionCard}>
            <Text style={styles.cardTitle}>Confirm Your Monthly Status</Text>
            <Text style={styles.cardHint}>
              If you did not spend anything this month, confirm "No Expenses" so the household admin
              knows you did not forget.
            </Text>
            <View style={{ gap: 10, marginTop: 12 }}>
              <AccessibleButton
                title={t('noExpensesThisMonth')}
                variant="outline"
                icon="check-decagram"
                loading={confirmMut.isPending}
                onPress={() => confirmMut.mutate('NO_EXPENSES')}
              />
              <AccessibleButton
                title={t('markCompleted')}
                icon="check-circle"
                loading={confirmMut.isPending}
                onPress={() => confirmMut.mutate('COMPLETED')}
              />
            </View>
          </View>

          <Text style={styles.sectionTitle}>Household Members Status</Text>
          {(query.data?.members ?? []).map(
            (m: { userId: string; displayName: string; fullName: string; status: string }) => {
              const badgeColor =
                m.status === 'COMPLETED' || m.status === 'NO_EXPENSES'
                  ? COLORS.success
                  : m.status === 'PENDING'
                    ? COLORS.warning
                    : COLORS.textMuted;
              return (
                <View key={m.userId} style={styles.memberRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.memberName}>{m.displayName}</Text>
                    <Text style={styles.memberFull}>{m.fullName}</Text>
                  </View>
                  <View style={[styles.badge, { backgroundColor: `${badgeColor}20` }]}>
                    <Text style={[styles.badgeText, { color: badgeColor }]}>{m.status}</Text>
                  </View>
                </View>
              );
            },
          )}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.background },
  content: { padding: SPACING.md, paddingBottom: 40 },
  actionCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: SPACING.lg,
  },
  cardTitle: { ...TYPOGRAPHY.h3 },
  cardHint: { fontSize: 13, color: COLORS.textSecondary, marginTop: 4, lineHeight: 19 },
  sectionTitle: { ...TYPOGRAPHY.h3, marginBottom: SPACING.sm },
  memberRow: {
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 8,
    flexDirection: 'row',
    alignItems: 'center',
  },
  memberName: { ...TYPOGRAPHY.bodyLarge, fontWeight: '700' },
  memberFull: { fontSize: 12, color: COLORS.textSecondary },
  badge: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 10 },
  badgeText: { fontSize: 12, fontWeight: '800' },
});
