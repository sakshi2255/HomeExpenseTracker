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

type Props = NativeStackScreenProps<RootStackParamList, 'MoneyLent'>;

export function MoneyLentScreen({ navigation }: Props) {
  const query = useQuery({
    queryKey: ['debts', 'LENT'],
    queryFn: () => debtsApi.list({ type: 'LENT' }),
  });

  return (
    <View style={{ flex: 1, backgroundColor: COLORS.background }}>
      <HeaderBar title="Money Lent" subtitle="Track money given to others" onBack={() => navigation.goBack()} />
      <View style={{ padding: SPACING.md, paddingBottom: 0 }}>
        <AccessibleButton
          title="Add Money Lent"
          icon="plus"
          onPress={() => navigation.navigate('AddMoneyLent')}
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
          ListEmptyComponent={<EmptyState title="No money lent records" />}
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
