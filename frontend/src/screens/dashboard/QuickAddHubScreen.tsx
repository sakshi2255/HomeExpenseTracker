import React from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { COLORS, SPACING, TYPOGRAPHY } from '../../theme/theme';
import { HeaderBar } from '../../components/navigation/HeaderBar';
import { AssistedBanner } from '../../components/common/StateComponents';
import { RootStackParamList } from '../../navigation/types';

type Nav = NativeStackNavigationProp<RootStackParamList>;

export function QuickAddHubScreen() {
  const navigation = useNavigation<Nav>();

  const actions = [
    {
      title: 'Add Home Expense',
      subtitle: 'Shared household groceries, bills, maintenance',
      icon: 'home-plus',
      color: COLORS.primary,
      onPress: () => navigation.navigate('AddHomeExpense', {}),
    },
    {
      title: 'Add Personal Expense',
      subtitle: 'Private individual spending',
      icon: 'account-cash',
      color: '#7C3AED',
      onPress: () => navigation.navigate('AddPersonalExpense', {}),
    },
    {
      title: 'Record Money Lent',
      subtitle: 'Track money given to someone',
      icon: 'hand-coin',
      color: '#0284C7',
      onPress: () => navigation.navigate('AddMoneyLent'),
    },
    {
      title: 'Record Money Borrowed',
      subtitle: 'Track money borrowed from someone',
      icon: 'bank-transfer-in',
      color: COLORS.warning,
      onPress: () => navigation.navigate('AddMoneyBorrowed'),
    },
    {
      title: 'Record Cash Transaction',
      subtitle: 'Add cash, bank-to-cash transfer, or adjustment',
      icon: 'cash-plus',
      color: COLORS.success,
      onPress: () => navigation.navigate('CashTransactionEntry', {}),
    },
    {
      title: 'Salary & Credit Balance',
      subtitle: 'Add/edit salary setup or credit salary to UPI/Bank account',
      icon: 'cash-check',
      color: '#16A34A',
      onPress: () => navigation.navigate('SalaryList'),
    },
  ];

  return (
    <View style={styles.screen}>
      <HeaderBar title="Quick Entry" subtitle="Choose what you want to record" />
      <AssistedBanner />
      <ScrollView contentContainerStyle={styles.content}>
        {actions.map((a) => (
          <TouchableOpacity key={a.title} style={styles.card} onPress={a.onPress}>
            <View style={[styles.iconBox, { backgroundColor: `${a.color}18` }]}>
              <MaterialCommunityIcons
                name={a.icon as keyof typeof MaterialCommunityIcons.glyphMap}
                size={30}
                color={a.color}
              />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.title}>{a.title}</Text>
              <Text style={styles.sub}>{a.subtitle}</Text>
            </View>
            <MaterialCommunityIcons name="chevron-right" size={26} color={COLORS.textMuted} />
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.background },
  content: { padding: SPACING.md, gap: 12 },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    padding: SPACING.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    minHeight: 82,
  },
  iconBox: { width: 54, height: 54, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  title: { ...TYPOGRAPHY.h3 },
  sub: { fontSize: 13, color: COLORS.textSecondary, marginTop: 3 },
});
