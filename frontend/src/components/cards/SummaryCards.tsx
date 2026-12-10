import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { COLORS, SPACING, TYPOGRAPHY } from '../../theme/theme';
import { formatINR, formatShortDate } from '../../utils/formatters';
import { ExpenseRecord } from '../../types/models';
import { useLanguage } from '../../context/LanguageContext';

export function SummaryMetricCard({
  title,
  value,
  subtitle,
  icon,
  accentColor = COLORS.primary,
  onPress,
}: {
  title: string;
  value: string;
  subtitle?: string;
  icon: keyof typeof MaterialCommunityIcons.glyphMap;
  accentColor?: string;
  onPress?: () => void;
}) {
  const Wrapper = onPress ? TouchableOpacity : View;
  return (
    <Wrapper style={[styles.metricCard, { borderLeftColor: accentColor }]} onPress={onPress}>
      <View style={styles.metricHeader}>
        <Text style={styles.metricTitle} numberOfLines={1}>
          {title}
        </Text>
        <View style={[styles.iconBadge, { backgroundColor: `${accentColor}1A` }]}>
          <MaterialCommunityIcons name={icon} size={22} color={accentColor} />
        </View>
      </View>
      <Text style={styles.metricValue}>{value}</Text>
      {subtitle ? <Text style={styles.metricSub}>{subtitle}</Text> : null}
    </Wrapper>
  );
}

export function ExpenseCard({
  expense,
  onPress,
}: {
  expense: ExpenseRecord;
  onPress?: () => void;
}) {
  const { language } = useLanguage();
  const categoryLabel =
    language === 'gu' && expense.categoryNameGu ? expense.categoryNameGu : expense.categoryName;
  const subLabel =
    language === 'gu' && expense.subcategoryNameGu
      ? expense.subcategoryNameGu
      : expense.subcategoryName;

  return (
    <TouchableOpacity style={styles.expenseCard} onPress={onPress} activeOpacity={0.75}>
      <View style={[styles.catCircle, { backgroundColor: `${expense.categoryColor}20` }]}>
        <MaterialCommunityIcons
          name={(expense.categoryIcon as keyof typeof MaterialCommunityIcons.glyphMap) || 'receipt'}
          size={24}
          color={expense.categoryColor}
        />
      </View>
      <View style={styles.expenseMid}>
        <Text style={styles.expenseDesc} numberOfLines={1}>
          {expense.description}
        </Text>
        <Text style={styles.expenseMeta}>
          {categoryLabel}
          {subLabel ? ` › ${subLabel}` : ''} • {formatShortDate(expense.expenseDate)}
        </Text>
        <Text style={styles.expenseMetaSmall}>
          {expense.paymentMethod}
          {expense.paymentSourceName ? ` (${expense.paymentSourceName})` : ''} • By{' '}
          {expense.accountOwnerName}
          {expense.entryMode === 'ASSISTED' ? ` (Assisted by ${expense.actualOperatorName})` : ''}
        </Text>
      </View>
      <View style={styles.expenseRight}>
        <Text style={styles.expenseAmount}>{formatINR(expense.amount)}</Text>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  metricCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    padding: SPACING.md,
    borderLeftWidth: 5,
    borderWidth: 1,
    borderColor: COLORS.border,
    minWidth: '47%',
    flex: 1,
  },
  metricHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  metricTitle: { fontSize: 14, fontWeight: '600', color: COLORS.textSecondary, flex: 1 },
  iconBadge: { width: 34, height: 34, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  metricValue: { fontSize: 22, fontWeight: '800', color: COLORS.secondary },
  metricSub: { fontSize: 12, color: COLORS.textMuted, marginTop: 4 },
  expenseCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    padding: SPACING.md,
    marginBottom: SPACING.sm,
    borderWidth: 1,
    borderColor: COLORS.border,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 72,
  },
  catCircle: {
    width: 46,
    height: 46,
    borderRadius: 23,
    alignItems: 'center',
    justifyContent: 'center',
  },
  expenseMid: { flex: 1 },
  expenseDesc: { ...TYPOGRAPHY.bodyLarge, fontWeight: '700' },
  expenseMeta: { fontSize: 13, color: COLORS.textSecondary, marginTop: 2 },
  expenseMetaSmall: { fontSize: 12, color: COLORS.textMuted, marginTop: 2 },
  expenseRight: { alignItems: 'flex-end' },
  expenseAmount: { fontSize: 17, fontWeight: '800', color: COLORS.secondary },
});
