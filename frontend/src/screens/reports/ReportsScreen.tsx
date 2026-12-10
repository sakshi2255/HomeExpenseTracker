import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { reportsApi } from '../../services/api.service';
import { extractApiErrorMessage } from '../../services/apiClient';
import { COLORS, SPACING, TYPOGRAPHY } from '../../theme/theme';
import { formatINR } from '../../utils/formatters';
import { HeaderBar } from '../../components/navigation/HeaderBar';
import {
  AccessibleButton,
  ErrorState,
  LoadingState,
} from '../../components/common/StateComponents';
import { CategoryBreakdownChart, SimpleBarChart } from '../../components/charts/SimpleCharts';
import { SummaryMetricCard } from '../../components/cards/SummaryCards';
import { RootStackParamList } from '../../navigation/types';
import { useLanguage } from '../../context/LanguageContext';

type Props = NativeStackScreenProps<RootStackParamList, 'Reports'>;

export function ReportsScreen({ navigation }: Props) {
  const { t } = useLanguage();
  const [preset, setPreset] = useState('this_month');

  const monthlyQuery = useQuery({
    queryKey: ['report-monthly', preset],
    queryFn: () => reportsApi.getMonthly({ preset }),
  });

  const catQuery = useQuery({
    queryKey: ['report-category', preset],
    queryFn: () => reportsApi.getCategory({ preset, scope: 'HOME' }),
  });

  const memberQuery = useQuery({
    queryKey: ['report-member', preset],
    queryFn: () => reportsApi.getMember({ preset }),
  });

  const sourceQuery = useQuery({
    queryKey: ['report-source', preset],
    queryFn: () => reportsApi.getPaymentSource({ preset }),
  });

  const isLoading =
    monthlyQuery.isLoading || catQuery.isLoading || memberQuery.isLoading || sourceQuery.isLoading;
  const error = monthlyQuery.error || catQuery.error;

  return (
    <View style={styles.screen}>
      <HeaderBar title={t('reports')} onBack={() => navigation.goBack()} />

      <View style={styles.filterRow}>
        {(['today', 'this_week', 'this_month', 'previous_month', 'this_year'] as const).map((p) => (
          <TouchableOpacity
            key={p}
            style={[styles.chip, preset === p && styles.chipActive]}
            onPress={() => setPreset(p)}
          >
            <Text style={[styles.chipText, preset === p && { color: '#FFFFFF' }]}>
              {p.replace('_', ' ').toUpperCase()}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {isLoading ? (
        <LoadingState />
      ) : error ? (
        <ErrorState message={extractApiErrorMessage(error)} onRetry={monthlyQuery.refetch} />
      ) : (
        <ScrollView contentContainerStyle={styles.content}>
          <View style={styles.grid}>
            <SummaryMetricCard
              title="Total Home Spend"
              value={formatINR(monthlyQuery.data?.total)}
              subtitle={`${monthlyQuery.data?.count ?? 0} transactions`}
              icon="chart-line"
              accentColor={COLORS.primary}
            />
            <SummaryMetricCard
              title="Cash vs Online"
              value={formatINR(sourceQuery.data?.cashVsOnline?.cashTotal)}
              subtitle={`Online: ${formatINR(sourceQuery.data?.cashVsOnline?.onlineTotal)}`}
              icon="credit-card"
              accentColor="#0284C7"
            />
          </View>

          <CategoryBreakdownChart
            title="Category-wise Expenditure"
            data={catQuery.data?.items ?? []}
          />

          <SimpleBarChart
            title="Member Contributions"
            data={(memberQuery.data?.items ?? []).map(
              (m: { displayName: string; total: number }) => ({
                label: m.displayName,
                value: m.total,
              }),
            )}
          />

          <View style={styles.card}>
            <Text style={styles.cardTitle}>Payment Source Breakdown</Text>
            {(sourceQuery.data?.bySource ?? []).map(
              (s: { nickname: string; total: number; count: number }, idx: number) => (
                <View key={idx} style={styles.row}>
                  <Text style={styles.rowLabel}>
                    {s.nickname} ({s.count})
                  </Text>
                  <Text style={styles.rowVal}>{formatINR(s.total)}</Text>
                </View>
              ),
            )}
          </View>

          <View style={{ gap: 12 }}>
            <AccessibleButton
              title="Open Passbook Table (All Transactions)"
              variant="secondary"
              icon="table-large"
              onPress={() => navigation.navigate('Passbook')}
            />
            <AccessibleButton
              title="Export PDF / Excel / CSV"
              icon="file-export"
              onPress={() => navigation.navigate('ExportReports')}
            />
          </View>
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.background },
  filterRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    padding: 10,
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  chip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: COLORS.surfaceVariant,
  },
  chipActive: { backgroundColor: COLORS.primary },
  chipText: { fontSize: 11, fontWeight: '700', color: COLORS.textSecondary },
  content: { padding: SPACING.md, paddingBottom: 40 },
  grid: { flexDirection: 'row', gap: 10, marginBottom: SPACING.md },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: SPACING.md,
  },
  cardTitle: { ...TYPOGRAPHY.h3, marginBottom: 8 },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.surfaceVariant,
  },
  rowLabel: { fontSize: 14, color: COLORS.textPrimary },
  rowVal: { fontSize: 14, fontWeight: '800', color: COLORS.secondary },
});
