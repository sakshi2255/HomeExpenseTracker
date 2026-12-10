import React, { useState } from 'react';
import { Text, View } from 'react-native';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { expensesApi } from '../../services/api.service';
import { extractApiErrorMessage } from '../../services/apiClient';
import { COLORS } from '../../theme/theme';
import { HeaderBar } from '../../components/navigation/HeaderBar';
import { AssistedBanner, ErrorState, LoadingState } from '../../components/common/StateComponents';
import { ExpenseForm, ExpenseFormValues } from '../../components/forms/ExpenseForm';
import { useCategories, usePaymentSources } from '../../hooks/useMasterData';
import { RootStackParamList } from '../../navigation/types';

type Props = NativeStackScreenProps<RootStackParamList, 'AddHomeExpense'>;

export function AddHomeExpenseScreen({ route, navigation }: Props) {
  const existing = route.params?.expense;
  const queryClient = useQueryClient();
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const categoriesQuery = useCategories('HOME');
  const sourcesQuery = usePaymentSources();

  const mutation = useMutation({
    mutationFn: async (values: ExpenseFormValues) => {
      const payload = {
        ...values,
        amount: Number(values.amount),
      };
      if (existing) {
        return expensesApi.updateHome(existing.id, payload);
      }
      return expensesApi.createHome(payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['home-expenses'] });
      queryClient.invalidateQueries({ queryKey: ['categories'] });
      queryClient.invalidateQueries({ queryKey: ['passbook'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['cash'] });
      navigation.goBack();
    },
    onError: (err) => {
      setErrorMsg(extractApiErrorMessage(err));
    },
  });

  if (categoriesQuery.isLoading || sourcesQuery.isLoading) {
    return (
      <View style={{ flex: 1, backgroundColor: COLORS.background }}>
        <HeaderBar title={existing ? 'Edit Home Expense' : 'Add Home Expense'} onBack={() => navigation.goBack()} />
        <LoadingState />
      </View>
    );
  }

  if (categoriesQuery.error) {
    return (
      <View style={{ flex: 1, backgroundColor: COLORS.background }}>
        <HeaderBar title="Home Expense" onBack={() => navigation.goBack()} />
        <ErrorState message={extractApiErrorMessage(categoriesQuery.error)} onRetry={categoriesQuery.refetch} />
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: COLORS.background }}>
      <HeaderBar
        title={existing ? 'Edit Home Expense' : 'Add Home Expense'}
        onBack={() => navigation.goBack()}
      />
      <AssistedBanner />
      {errorMsg ? (
        <Text style={{ color: COLORS.error, fontWeight: '700', padding: 12, textAlign: 'center' }}>
          {errorMsg}
        </Text>
      ) : null}
      <ExpenseForm
        categories={categoriesQuery.data ?? []}
        paymentSources={sourcesQuery.data ?? []}
        categoryScope="HOME"
        defaultValues={
          existing
            ? {
                amount: String(existing.amount),
                categoryId: existing.categoryId,
                subcategoryId: existing.subcategoryId ?? null,
                description: existing.description,
                expenseDate: existing.expenseDate.slice(0, 10),
                paymentMethod: existing.paymentMethod,
                paymentSourceId: existing.paymentSourceId,
                notes: existing.notes ?? '',
                customFields: existing.customFields ?? null,
              }
            : undefined
        }
        submitLabel={existing ? 'Update Home Expense' : 'Save Home Expense'}
        isSubmitting={mutation.isPending}
        onSubmit={(values) => mutation.mutate(values)}
      />
    </View>
  );
}
