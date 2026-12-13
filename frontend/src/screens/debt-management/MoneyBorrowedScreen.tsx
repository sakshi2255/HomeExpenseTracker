import React from 'react';
import { FlatList, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { debtsApi } from '../../services/api.service';
import { extractApiErrorMessage } from '../../services/apiClient';
import { COLORS, SPACING } from '../../theme/theme';
import { HeaderBar } from '../../components/navigation/HeaderBar';
import {
  AccessibleButton,
  EmptyState,
  ErrorState,
  LoadingState,
} from '../../components/common/StateComponents';
import { DebtItemCard } from './DebtOverviewScreen';
import { RootStackParamList } from '../../navigation/types';

type Props = NativeStackScreenProps<RootStackParamList, 'MoneyBorrowed'>;

export function MoneyBorrowedScreen({ navigation }: Props) {
  const query = useQuery({
    queryKey: ['debts', 'BORROWED'],
    queryFn: () => debtsApi.list({ type: 'BORROWED' }),
  });

  return (
    <View style={{ flex: 1, backgroundColor: COLORS.background }}>
      <HeaderBar
        title="Money Borrowed"
        subtitle="Track loans and borrowed funds"
        onBack={() => navigation.goBack()}
      />
      <View style={{ padding: SPACING.md, paddingBottom: 0 }}>
        <AccessibleButton
          title="Add Money Borrowed"
          variant="secondary"
          icon="plus"
          onPress={() => navigation.navigate('AddMoneyBorrowed')}
        />
      </View>
      {query.isLoading ? (
        <LoadingState />
      ) : query.error ? (
        <ErrorState message={extractApiErrorMessage(query.error)} onRetry={query.refetch} />
      ) : (
        <FlatList
          data={query.data ?? []}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={{ padding: SPACING.md }}
          ListEmptyComponent={<EmptyState title="No borrowed money records" />}
          renderItem={({ item }) => (
            <DebtItemCard
              debt={item}
              onPress={() => navigation.navigate('RepaymentHistory', { debtId: item.id })}
              onRepay={() => navigation.navigate('RepaymentEntry', { debtId: item.id })}
            />
          )}
        />
      )}
    </View>
  );
}
