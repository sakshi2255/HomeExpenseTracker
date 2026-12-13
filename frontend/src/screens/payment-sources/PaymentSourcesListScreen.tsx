import React, { useState } from 'react';
import { FlatList, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { masterDataApi } from '../../services/api.service';
import { extractApiErrorMessage } from '../../services/apiClient';
import { COLORS, SPACING, TYPOGRAPHY } from '../../theme/theme';
import { formatINR } from '../../utils/formatters';
import { HeaderBar } from '../../components/navigation/HeaderBar';
import {
  AccessibleButton,
  EmptyState,
  ErrorState,
  LoadingState,
} from '../../components/common/StateComponents';
import { ConfirmModal } from '../../components/modals/ConfirmModal';
import { PaymentSource } from '../../types/models';
import { RootStackParamList } from '../../navigation/types';
import { useLanguage } from '../../context/LanguageContext';

type Props = NativeStackScreenProps<RootStackParamList, 'PaymentSourcesList'>;

export function PaymentSourcesListScreen({ navigation }: Props) {
  const { t } = useLanguage();
  const queryClient = useQueryClient();
  const [toDelete, setToDelete] = useState<PaymentSource | null>(null);

  const query = useQuery({
    queryKey: ['payment-sources', 'all'],
    queryFn: () => masterDataApi.listPaymentSources(true),
  });

  const deleteMut = useMutation({
    mutationFn: (id: number) => masterDataApi.deletePaymentSource(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['payment-sources'] });
      setToDelete(null);
    },
  });

  return (
    <View style={styles.screen}>
      <HeaderBar title={t('paymentSources')} onBack={() => navigation.goBack()} />
      <View style={{ padding: SPACING.md, paddingBottom: 0 }}>
        <AccessibleButton
          title="Add Payment Source"
          icon="credit-card-plus"
          onPress={() => navigation.navigate('AddPaymentSource', {})}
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
          ListEmptyComponent={<EmptyState title="No payment sources configured" />}
          renderItem={({ item }) => (
            <TouchableOpacity
              style={styles.card}
              onPress={() => navigation.navigate('AddPaymentSource', { source: item })}
            >
              <View style={{ flex: 1 }}>
                <Text style={styles.title}>
                  {item.nickname}
                  {item.lastFourDigits ? ` (••${item.lastFourDigits})` : ''}
                </Text>
                <Text style={styles.sub}>
                  {item.type} • {item.provider} •{' '}
                  {item.isShared ? 'Shared Household' : item.ownerName ?? 'Personal'}
                </Text>
                <Text style={{ fontSize: 14, fontWeight: '800', color: COLORS.primary, marginTop: 4 }}>
                  Balance: {formatINR(item.currentBalance)}
                </Text>
              </View>
              <TouchableOpacity onPress={() => setToDelete(item)} style={{ padding: 6 }}>
                <MaterialCommunityIcons name="delete-outline" size={24} color={COLORS.error} />
              </TouchableOpacity>
            </TouchableOpacity>
          )}
        />
      )}

      <ConfirmModal
        visible={Boolean(toDelete)}
        title="Remove Payment Source"
        message={`Remove "${toDelete?.nickname}"? Historical transactions remain preserved.`}
        confirmLabel="Remove"
        isDanger
        onCancel={() => setToDelete(null)}
        onConfirm={() => toDelete && deleteMut.mutate(toDelete.id)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.background },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 10,
    flexDirection: 'row',
    alignItems: 'center',
  },
  title: { ...TYPOGRAPHY.h3 },
  sub: { fontSize: 13, color: COLORS.textSecondary, marginTop: 2 },
});
