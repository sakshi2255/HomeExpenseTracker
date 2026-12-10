import React, { useState } from 'react';
import { Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { adminApi } from '../../services/api.service';
import { extractApiErrorMessage } from '../../services/apiClient';
import { COLORS, SPACING, TYPOGRAPHY } from '../../theme/theme';
import { HeaderBar } from '../../components/navigation/HeaderBar';
import { AccessibleButton } from '../../components/common/StateComponents';
import { RootStackParamList } from '../../navigation/types';

type Props = NativeStackScreenProps<RootStackParamList, 'BackupRestore'>;

export function BackupRestoreScreen({ navigation }: Props) {
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleBackup = async () => {
    try {
      setLoading(true);
      const snapshot = await adminApi.getBackupSnapshot();
      const json = JSON.stringify(snapshot, null, 2);

      if (Platform.OS === 'web') {
        const blob = new Blob([json], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `family_household_backup_${new Date().toISOString().slice(0, 10)}.json`;
        a.click();
        setStatusMsg('Backup JSON downloaded successfully.');
      } else {
        const uri = `${FileSystem.documentDirectory}household_backup.json`;
        await FileSystem.writeAsStringAsync(uri, json);
        if (await Sharing.isAvailableAsync()) {
          await Sharing.shareAsync(uri);
        }
        setStatusMsg(`Backup exported to ${uri}`);
      }
    } catch (err) {
      setStatusMsg(extractApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.screen}>
      <HeaderBar title="Backup & Restore" onBack={() => navigation.goBack()} />
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.card}>
          <Text style={styles.title}>PostgreSQL Household Snapshot</Text>
          <Text style={styles.desc}>
            Export a complete JSON snapshot of household expenses, categories, payment sources,
            debts, repayments, and cash ledger transactions. All restore operations must be
            performed by your system administrator using PostgreSQL pg_restore or Prisma tools.
          </Text>
        </View>

        {statusMsg ? <Text style={styles.status}>{statusMsg}</Text> : null}

        <AccessibleButton
          title="Download Full Household Backup"
          icon="database-export"
          loading={loading}
          onPress={handleBackup}
        />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.background },
  content: { padding: SPACING.md },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: SPACING.lg,
  },
  title: { ...TYPOGRAPHY.h3, marginBottom: 8 },
  desc: { fontSize: 14, color: COLORS.textSecondary, lineHeight: 20 },
  status: { fontWeight: '700', color: COLORS.primary, marginBottom: 14 },
});
