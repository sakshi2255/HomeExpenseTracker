import React, { useState } from 'react';
import { FlatList, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { cashApi } from '../../services/api.service';
import { extractApiErrorMessage } from '../../services/apiClient';
import { COLORS, SPACING, TYPOGRAPHY } from '../../theme/theme';
import { formatINR, formatShortDate } from '../../utils/formatters';
import { HeaderBar } from '../../components/navigation/HeaderBar';
import {
  AccessibleButton,
  EmptyState,
  ErrorState,
  LoadingState,
} from '../../components/common/StateComponents';
import { RootStackParamList } from '../../navigation/types';
import { useLanguage } from '../../context/LanguageContext';

type Props = NativeStackScreenProps<RootStackParamList, 'CashManagement'>;

export function CashManagementScreen({ navigation }: Props) {
  const { t } = useLanguage();
  const queryClient = useQueryClient();
  const [newWalletName, setNewWalletName] = useState('');
  const [openingBalance, setOpeningBalance] = useState('0');
  const [showCreateWallet, setShowCreateWallet] = useState(false);

  const overviewQuery = useQuery({
    queryKey: ['cash', 'overview'],
    queryFn: cashApi.getOverview,
  });

  const createWalletMut = useMutation({
    mutationFn: () =>
      cashApi.createWallet({
        name: newWalletName.trim() || 'Household Cash Box',
        openingBalance: Number(openingBalance || 0),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cash'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      setNewWalletName('');
      setOpeningBalance('0');
      setShowCreateWallet(false);
    },
  });

  const txQuery = useQuery({
    queryKey: ['cash', 'transactions'],
    queryFn: () => cashApi.listTransactions({ limit: 40 }),
  });

  const isLoading = overviewQuery.isLoading || txQuery.isLoading;
  const error = overviewQuery.error || txQuery.error;

  return (
    <View style={styles.screen}>
      <HeaderBar title={t('cashManagement')} onBack={() => navigation.goBack()} />
      {isLoading ? (
        <LoadingState />
      ) : error ? (
        <ErrorState
          message={extractApiErrorMessage(error)}
          onRetry={() => {
            overviewQuery.refetch();
            txQuery.refetch();
          }}
        />
      ) : (
        <FlatList
          data={txQuery.data?.data ?? []}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={{ padding: SPACING.md, paddingBottom: 32 }}
          ListHeaderComponent={
            <View>
              <View style={styles.balanceCard}>
                <Text style={styles.balanceLabel}>Total Household Cash Balance</Text>
                <Text style={styles.balanceValue}>
                  {formatINR(overviewQuery.data?.totalCashBalance)}
                </Text>
                <Text style={styles.balanceHint}>
                  Calculated dynamically from persisted ledger transactions
                </Text>
              </View>

              {(overviewQuery.data?.wallets ?? []).map((w) => (
                <TouchableOpacity
                  key={w.id}
                  style={styles.walletCard}
                  onPress={() => navigation.navigate('CashTransactionEntry', { walletId: w.id })}
                >
                  <View>
                    <Text style={styles.walletName}>{w.name}</Text>
                    <Text style={styles.walletType}>{w.walletType}</Text>
                  </View>
                  <Text style={styles.walletBal}>{formatINR(w.currentBalance)}</Text>
                </TouchableOpacity>
              ))}

              <View style={{ marginVertical: SPACING.md, gap: 10 }}>
                {(overviewQuery.data?.wallets ?? []).length > 0 ? (
                  <AccessibleButton
                    title="Add Cash Entry / Bank Transfer"
                    icon="cash-plus"
                    onPress={() =>
                      navigation.navigate('CashTransactionEntry', {
                        walletId: overviewQuery.data?.wallets?.[0]?.id,
                      })
                    }
                  />
                ) : null}
                <AccessibleButton
                  title={showCreateWallet ? 'Cancel Wallet Creation' : 'Create Cash Wallet'}
                  variant="outline"
                  icon="wallet-plus"
                  onPress={() => setShowCreateWallet((s) => !s)}
                />
              </View>

              {showCreateWallet ? (
                <View style={styles.createWalletBox}>
                  <Text style={styles.createWalletTitle}>New Cash Wallet</Text>
                  <TextInput
                    style={styles.input}
                    value={newWalletName}
                    onChangeText={setNewWalletName}
                    placeholder="Wallet name (e.g. Household Cash Box)"
                  />
                  <TextInput
                    style={styles.input}
                    value={openingBalance}
                    onChangeText={setOpeningBalance}
                    keyboardType="decimal-pad"
                    placeholder="Opening Balance (₹)"
                  />
                  <AccessibleButton
                    title="Save Cash Wallet"
                    icon="check"
                    loading={createWalletMut.isPending}
                    onPress={() => createWalletMut.mutate()}
                  />
                </View>
              ) : null}

              <Text style={styles.sectionTitle}>Cash Ledger History</Text>
            </View>
          }
          ListEmptyComponent={<EmptyState title="No cash transactions yet" />}
          renderItem={({ item }) => {
            const isPositive = item.signedAmount >= 0;
            return (
              <View style={styles.txRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.txDesc}>{item.description}</Text>
                  <Text style={styles.txMeta}>
                    {item.type} • {formatShortDate(item.transactionDate)} • Balance:{' '}
                    {formatINR(item.balanceAfter)}
                  </Text>
                </View>
                <Text style={[styles.txAmt, { color: isPositive ? COLORS.success : COLORS.error }]}>
                  {isPositive ? '+' : '-'}
                  {formatINR(item.amount)}
                </Text>
              </View>
            );
          }}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.background },
  balanceCard: {
    backgroundColor: COLORS.primary,
    borderRadius: 16,
    padding: SPACING.lg,
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  balanceLabel: { fontSize: 15, fontWeight: '600', color: '#CCFBF1' },
  balanceValue: { fontSize: 32, fontWeight: '800', color: '#FFFFFF', marginTop: 4 },
  balanceHint: { fontSize: 12, color: '#CCFBF1', marginTop: 6, textAlign: 'center' },
  walletCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  walletName: { ...TYPOGRAPHY.bodyLarge, fontWeight: '700' },
  walletType: { fontSize: 12, color: COLORS.textSecondary },
  walletBal: { fontSize: 18, fontWeight: '800', color: COLORS.secondary },
  sectionTitle: { ...TYPOGRAPHY.h3, marginBottom: SPACING.sm },
  txRow: {
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  txDesc: { fontSize: 15, fontWeight: '700', color: COLORS.textPrimary },
  txMeta: { fontSize: 12, color: COLORS.textSecondary, marginTop: 2 },
  txAmt: { fontSize: 16, fontWeight: '800' },
  createWalletBox: {
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 10,
    marginBottom: SPACING.md,
  },
  createWalletTitle: { ...TYPOGRAPHY.h3 },
  input: {
    backgroundColor: COLORS.background,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    minHeight: 48,
    fontSize: 15,
  },
});
