import React, { useState } from 'react';
import { FlatList, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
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
import { ConfirmModal } from '../../components/modals/ConfirmModal';
import { ExpenseRecord } from '../../types/models';
import { RootStackParamList } from '../../navigation/types';

type Props = NativeStackScreenProps<RootStackParamList, 'PersonalExpensesList'>;

export function PersonalExpensesListScreen({ navigation }: Props) {
  const { t } = useLanguage();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [selectedForAction, setSelectedForAction] = useState<ExpenseRecord | null>(null);

  const query = useQuery({
    queryKey: ['personal-expenses', search],
    queryFn: () => expensesApi.listPersonal({ search: search || undefined, limit: 50 }),
  });

  const deleteMut = useMutation({
    mutationFn: (id: number) => expensesApi.deletePersonal(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['personal-expenses'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      setSelectedForAction(null);
    },
  });

  return (
    <View style={styles.screen}>
      <HeaderBar title={t('personalExpenses')} onBack={() => navigation.goBack()} />
      <AssistedBanner />

      <View style={styles.privacyNote}>
        <MaterialCommunityIcons name="lock" size={18} color={COLORS.primaryDark} />
        <Text style={styles.privacyText}>
          Private to your account and excluded from shared household totals.
        </Text>
      </View>

      <View style={styles.searchBox}>
        <MaterialCommunityIcons name="magnify" size={22} color={COLORS.textMuted} />
        <TextInput
          style={styles.searchInput}
          value={search}
          onChangeText={setSearch}
          placeholder="Search personal expenses..."
          placeholderTextColor={COLORS.textMuted}
        />
      </View>

      {query.isLoading ? (
        <LoadingState />
      ) : query.error ? (
        <ErrorState message={extractApiErrorMessage(query.error)} onRetry={query.refetch} />
      ) : (
        <FlatList
          data={query.data?.data ?? []}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={{ padding: SPACING.md, paddingBottom: 90 }}
          ListEmptyComponent={
            <EmptyState
              title="No personal expenses yet"
              subtitle="Record your private expenses here."
              actionLabel="Add Personal Expense"
              onAction={() => navigation.navigate('AddPersonalExpense', {})}
            />
          }
          renderItem={({ item }) => (
            <ExpenseCard
              expense={item}
              onPress={() => setSelectedForAction(item)}
            />
          )}
        />
      )}

      <TouchableOpacity
        style={styles.fab}
        onPress={() => navigation.navigate('AddPersonalExpense', {})}
      >
        <MaterialCommunityIcons name="plus" size={30} color="#FFFFFF" />
      </TouchableOpacity>

      <ConfirmModal
        visible={Boolean(selectedForAction)}
        title={selectedForAction?.description ?? 'Personal Expense'}
        message="Choose an action: Delete this personal expense or Edit it?"
        confirmLabel="Delete"
        isDanger
        onCancel={() => {
          const item = selectedForAction;
          setSelectedForAction(null);
          if (item) navigation.navigate('AddPersonalExpense', { expense: item });
        }}
        onConfirm={() => {
          if (selectedForAction) deleteMut.mutate(selectedForAction.id);
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.background },
  privacyNote: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.primaryLight,
    paddingHorizontal: SPACING.md,
    paddingVertical: 10,
  },
  privacyText: { fontSize: 13, fontWeight: '600', color: COLORS.secondary, flex: 1 },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    margin: SPACING.md,
    marginBottom: 4,
    paddingHorizontal: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    minHeight: 46,
    gap: 8,
  },
  searchInput: { flex: 1, fontSize: 15, color: COLORS.textPrimary },
  fab: {
    position: 'absolute',
    right: 20,
    bottom: 20,
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#7C3AED',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 5,
  },
});
