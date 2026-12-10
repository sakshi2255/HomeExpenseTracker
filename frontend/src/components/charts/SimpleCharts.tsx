import React from 'react';
import { Dimensions, StyleSheet, Text, View } from 'react-native';
import { VictoryAxis, VictoryBar, VictoryChart, VictoryPie, VictoryTheme } from 'victory-native';
import { COLORS, SPACING, TYPOGRAPHY } from '../../theme/theme';
import { formatINR } from '../../utils/formatters';

const chartWidth = Math.min(Dimensions.get('window').width - 48, 380);

export function CategoryBreakdownChart({
  data,
  title,
}: {
  data: Array<{ name: string; total: number; color: string }>;
  title: string;
}) {
  if (!data || data.length === 0) return null;

  const pieData = data.slice(0, 6).map((item) => ({
    x: item.name,
    y: item.total,
    color: item.color,
  }));

  return (
    <View style={styles.card}>
      <Text style={styles.title}>{title}</Text>
      <View style={styles.chartWrap}>
        <VictoryPie
          data={pieData}
          width={chartWidth}
          height={210}
          innerRadius={45}
          colorScale={pieData.map((d) => d.color || COLORS.primary)}
          labels={() => ''}
        />
      </View>
      <View style={styles.legend}>
        {data.slice(0, 6).map((item) => (
          <View key={item.name} style={styles.legendRow}>
            <View style={[styles.dot, { backgroundColor: item.color || COLORS.primary }]} />
            <Text style={styles.legendLabel} numberOfLines={1}>
              {item.name}
            </Text>
            <Text style={styles.legendValue}>{formatINR(item.total)}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

export function SimpleBarChart({
  data,
  title,
}: {
  data: Array<{ label: string; value: number }>;
  title: string;
}) {
  if (!data || data.length === 0) return null;

  return (
    <View style={styles.card}>
      <Text style={styles.title}>{title}</Text>
      <VictoryChart
        theme={VictoryTheme.material}
        width={chartWidth}
        height={220}
        domainPadding={{ x: 20 }}
      >
        <VictoryAxis
          style={{
            tickLabels: { fontSize: 10, fill: COLORS.textSecondary, angle: -20 },
          }}
        />
        <VictoryAxis
          dependentAxis
          tickFormat={(t) => `₹${Math.round(Number(t))}`}
          style={{ tickLabels: { fontSize: 10, fill: COLORS.textSecondary } }}
        />
        <VictoryBar
          data={data.slice(0, 8)}
          x="label"
          y="value"
          style={{ data: { fill: COLORS.primary, width: 22 } }}
        />
      </VictoryChart>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: SPACING.md,
  },
  title: { ...TYPOGRAPHY.h3, marginBottom: SPACING.sm },
  chartWrap: { alignItems: 'center' },
  legend: { marginTop: SPACING.sm, gap: 6 },
  legendRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  dot: { width: 12, height: 12, borderRadius: 6 },
  legendLabel: { flex: 1, fontSize: 14, color: COLORS.textPrimary },
  legendValue: { fontSize: 14, fontWeight: '700', color: COLORS.secondary },
});
