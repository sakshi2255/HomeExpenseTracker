import React, { useState } from 'react';
import { FlatList, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { expensesApi } from '../../services/api.service';
import { extractApiErrorMessage } from '../../services/apiClient';
import { COLORS, SPACING } from '../../theme/theme';
import { useLanguage } from '../../context/LanguageContext';
import { HeaderBar } from '../../components/navigation/HeaderBar';
import {
  AssistedBanner,
  EmptyState,
  ErrorState,
  LoadingState,
} from '../../components/common/StateComponents';
import { ExpenseCard } from '../../components/cards/SummaryCards';
import { useCategories } from '../../hooks/useMasterData';
import { RootStackParamList } from '../../navigation/types';

type Nav = NativeStackNavigationProp<RootStackParamList>;

export function HomeExpensesListScreen() {
  const { t } = useLanguage();
  const navigation = useNavigation<Nav>();
  const [search, setSearch] = useState('');
  const [selectedCategoryId, setSelectedCategoryId] = useState<number | undefined>(undefined);
  const [sortOrder, setSortOrder] = useState<'desc' | 'asc'>('desc');

  const categoriesQuery = useCategories('HOME');
  const expensesQuery = useQuery({
    queryKey: ['home-expenses', search, selectedCategoryId, sortOrder],
    queryFn: () =>
      expensesApi.listHome({
        search: search || undefined,
        categoryId: selectedCategoryId,
        sortOrder,
        limit: 50,
      }),
  });

  return (
    <View style={styles.screen}>
      <HeaderBar
        title={t('homeExpenses')}
        rightAction={
          <View style={{ flexDirection: 'row', gap: 6 }}>
            <TouchableOpacity
              style={styles.switchBtn}
              onPress={() => navigation.navigate('Passbook')}
            >
              <Text style={styles.switchBtnText}>Passbook</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.switchBtn}
              onPress={() => navigation.navigate('PersonalExpensesList')}
            >
              <Text style={styles.switchBtnText}>Personal</Text>
            </TouchableOpacity>
          </View>
        }
      />
      <AssistedBanner />

      <View style={styles.controls}>
        <View style={styles.searchRow}>
          <MaterialCommunityIcons name="magnify" size={22} color={COLORS.textMuted} />
          <TextInput
            style={styles.searchInput}
            value={search}
            onChangeText={setSearch}
            placeholder="Search home expenses..."
            placeholderTextColor={COLORS.textMuted}
          />
          <TouchableOpacity
            onPress={() => setSortOrder((s) => (s === 'desc' ? 'asc' : 'desc'))}
            style={styles.sortBtn}
          >
            <MaterialCommunityIcons
              name={sortOrder === 'desc' ? 'sort-descending' : 'sort-ascending'}
              size={22}
              color={COLORS.primary}
            />
          </TouchableOpacity>
        </View>

        <FlatList
          horizontal
          showsHorizontalScrollIndicator={false}
          data={[{ id: 0, name: 'All' }, ...(categoriesQuery.data ?? [])]}
          keyExtractor={(item) => (item.id === 0 ? 'all' : String(item.id))}
          contentContainerStyle={{ gap: 8, paddingTop: 8 }}
          renderItem={({ item }) => {
            const active = (selectedCategoryId ?? 0) === item.id;
            return (
              <TouchableOpacity
                style={[styles.catChip, active && styles.catChipActive]}
                onPress={() => setSelectedCategoryId(item.id === 0 ? undefined : item.id)}
              >
                <Text style={[styles.catChipText, active && { color: '#FFFFFF' }]}>
                  {item.name}
                </Text>
              </TouchableOpacity>
            );
          }}
        />
      </View>

      {expensesQuery.isLoading ? (
        <LoadingState />
      ) : expensesQuery.error ? (
        <ErrorState
          message={extractApiErrorMessage(expensesQuery.error)}
          onRetry={expensesQuery.refetch}
        />
      ) : (
        <FlatList
          data={expensesQuery.data?.data ?? []}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={styles.list}
          onRefresh={expensesQuery.refetch}
          refreshing={expensesQuery.isRefetching}
          ListEmptyComponent={
            <EmptyState
              title="No home expenses found"
              subtitle="Tap + Add Expense to record your household spending."
              actionLabel="Add Home Expense"
              onAction={() => navigation.navigate('AddHomeExpense', {})}
            />
          }
          renderItem={({ item }) => (
            <ExpenseCard
              expense={item}
              onPress={() => navigation.navigate('HomeExpenseDetail', { id: item.id })}
            />
          )}
        />
      )}

      <TouchableOpacity
        style={styles.fab}
        onPress={() => navigation.navigate('AddHomeExpense', {})}
        accessibilityLabel="Add Home Expense"
      >
        <MaterialCommunityIcons name="plus" size={30} color="#FFFFFF" />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.background },
  switchBtn: {
    backgroundColor: 'rgba(255,255,255,0.18)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  switchBtnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 13 },
  controls: {
    backgroundColor: COLORS.surface,
    padding: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surfaceVariant,
    borderRadius: 10,
    paddingHorizontal: 12,
    minHeight: 46,
    gap: 8,
  },
  searchInput: { flex: 1, fontSize: 15, color: COLORS.textPrimary },
  sortBtn: { padding: 4 },
  catChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: COLORS.surfaceVariant,
  },
  catChipActive: { backgroundColor: COLORS.primary },
  catChipText: { fontSize: 13, fontWeight: '600', color: COLORS.textSecondary },
  list: { padding: SPACING.md, paddingBottom: 90 },
  fab: {
    position: 'absolute',
    right: 20,
    bottom: 20,
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 5,
  },
});
