import React, { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { adminApi } from '../../services/api.service';
import { extractApiErrorMessage } from '../../services/apiClient';
import { COLORS, SPACING, TYPOGRAPHY } from '../../theme/theme';
import { HeaderBar } from '../../components/navigation/HeaderBar';
import {
  AccessibleButton,
  ErrorState,
  LoadingState,
} from '../../components/common/StateComponents';
import { RootStackParamList } from '../../navigation/types';

type Props = NativeStackScreenProps<RootStackParamList, 'AppSettings'>;

export function AppSettingsScreen({ navigation }: Props) {
  const queryClient = useQueryClient();
  const query = useQuery({
    queryKey: ['household-settings'],
    queryFn: adminApi.getHouseholdSettings,
  });

  const [householdName, setHouseholdName] = useState('');
  const [adminViewPersonal, setAdminViewPersonal] = useState(false);
  const [membersViewCash, setMembersViewCash] = useState(true);
  const [individualWallets, setIndividualWallets] = useState(false);
  const [budgetLimit, setBudgetLimit] = useState('');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  useEffect(() => {
    if (query.data) {
      setHouseholdName(query.data.householdName ?? '');
      setAdminViewPersonal(Boolean(query.data.adminCanViewPersonalExpenses));
      setMembersViewCash(Boolean(query.data.membersCanViewHouseholdCash));
      setIndividualWallets(Boolean(query.data.enableIndividualCashWallets));
      setBudgetLimit(query.data.monthlyBudgetLimit ? String(query.data.monthlyBudgetLimit) : '');
    }
  }, [query.data]);

  const mutation = useMutation({
    mutationFn: () =>
      adminApi.updateHouseholdSettings({
        householdName: householdName.trim() || undefined,
        adminCanViewPersonalExpenses: adminViewPersonal,
        membersCanViewHouseholdCash: membersViewCash,
        enableIndividualCashWallets: individualWallets,
        monthlyBudgetLimit: budgetLimit ? Number(budgetLimit) : null,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['household-settings'] });
      setStatusMsg('Household settings saved!');
    },
    onError: (e) => setStatusMsg(extractApiErrorMessage(e)),
  });

  return (
    <View style={styles.screen}>
      <HeaderBar title="Application Settings" onBack={() => navigation.goBack()} />
      {query.isLoading ? (
        <LoadingState />
      ) : query.error ? (
        <ErrorState message={extractApiErrorMessage(query.error)} onRetry={query.refetch} />
      ) : (
        <ScrollView contentContainerStyle={styles.content}>
          <Text style={styles.label}>Household Name</Text>
          <TextInput style={styles.input} value={householdName} onChangeText={setHouseholdName} />

          <Text style={styles.label}>Monthly Household Budget Limit (₹, Optional)</Text>
          <TextInput
            style={styles.input}
            value={budgetLimit}
            onChangeText={setBudgetLimit}
            keyboardType="decimal-pad"
          />

          <View style={styles.switchCard}>
            <Text style={styles.switchTitle}>Admin Can View Non-Private Personal Expenses</Text>
            <Switch value={adminViewPersonal} onValueChange={setAdminViewPersonal} />
          </View>

          <View style={styles.switchCard}>
            <Text style={styles.switchTitle}>Members Can View Household Cash Balance</Text>
            <Switch value={membersViewCash} onValueChange={setMembersViewCash} />
          </View>

          <View style={styles.switchCard}>
            <Text style={styles.switchTitle}>Enable Individual Member Cash Wallets</Text>
            <Switch value={individualWallets} onValueChange={setIndividualWallets} />
          </View>

          {statusMsg ? <Text style={styles.status}>{statusMsg}</Text> : null}

          <View style={{ marginTop: SPACING.lg }}>
            <AccessibleButton
              title="Save Settings"
              icon="content-save"
              loading={mutation.isPending}
              onPress={() => mutation.mutate()}
            />
          </View>
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.background },
  content: { padding: SPACING.md, paddingBottom: 40 },
  label: { ...TYPOGRAPHY.bodyLarge, fontWeight: '700', marginTop: SPACING.md, marginBottom: 6 },
  input: {
    backgroundColor: COLORS.surface,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    minHeight: 50,
    fontSize: 16,
  },
  switchCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginTop: SPACING.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  switchTitle: { flex: 1, fontSize: 15, fontWeight: '600' },
  status: { marginTop: 12, fontWeight: '700', color: COLORS.primary },
});
