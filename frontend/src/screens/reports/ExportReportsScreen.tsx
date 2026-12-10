import React, { useState } from 'react';
import { Platform, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { API_BASE_URL } from '../../config/api.config';
import { tokenStorage } from '../../services/storage.service';
import { useCategories } from '../../hooks/useMasterData';
import { COLORS, SPACING, TYPOGRAPHY } from '../../theme/theme';
import { HeaderBar } from '../../components/navigation/HeaderBar';
import { AccessibleButton } from '../../components/common/StateComponents';
import { RootStackParamList } from '../../navigation/types';

type Props = NativeStackScreenProps<RootStackParamList, 'ExportReports'>;

export function ExportReportsScreen({ navigation }: Props) {
  const [format, setFormat] = useState<'pdf' | 'xlsx' | 'csv'>('pdf');
  const [reportType, setReportType] = useState<
    'passbook' | 'home_expenses' | 'personal_expenses' | 'category' | 'member' | 'debt'
  >('passbook');
  const [preset, setPreset] = useState('this_month');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [search, setSearch] = useState('');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const categoriesQuery = useCategories();

  const handleExport = async () => {
    try {
      setLoading(true);
      setStatusMsg(null);
      const token = await tokenStorage.getAccessToken();
      const params = new URLSearchParams({
        format,
        reportType,
        preset,
        ...(preset === 'custom' && startDate ? { startDate } : {}),
        ...(preset === 'custom' && endDate ? { endDate } : {}),
        ...(paymentMethod ? { paymentMethod } : {}),
        ...(categoryId ? { categoryId } : {}),
        ...(search.trim() ? { search: search.trim() } : {}),
      });
      const url = `${API_BASE_URL}/reports/export?${params.toString()}`;

      if (Platform.OS === 'web') {
        const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
        if (!res.ok) throw new Error('Export failed');
        const blob = await res.blob();
        const blobUrl = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = blobUrl;
        a.download = `family_report_${reportType}.${format}`;
        a.click();
        setStatusMsg('Report downloaded successfully!');
      } else {
        const fileUri = `${FileSystem.documentDirectory}family_${reportType}.${format}`;
        const downloaded = await FileSystem.downloadAsync(url, fileUri, {
          headers: { Authorization: `Bearer ${token ?? ''}` },
        });
        if (await Sharing.isAvailableAsync()) {
          await Sharing.shareAsync(downloaded.uri);
        }
        setStatusMsg(`Exported to ${downloaded.uri}`);
      }
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'Export failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.screen}>
      <HeaderBar title="Export Filtered Reports" onBack={() => navigation.goBack()} />
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.label}>Select Report Type</Text>
        <View style={styles.row}>
          {[
            { key: 'passbook', label: 'All Transactions (Passbook)' },
            { key: 'home_expenses', label: 'Home Expenses' },
            { key: 'personal_expenses', label: 'Personal Expenses' },
            { key: 'category', label: 'Category Summary' },
            { key: 'member', label: 'Member Contributions' },
            { key: 'debt', label: 'Debt Summary' },
          ].map((r) => (
            <TouchableOpacity
              key={r.key}
              style={[styles.chip, reportType === r.key && styles.chipActive]}
              onPress={() => setReportType(r.key as typeof reportType)}
            >
              <Text style={[styles.chipText, reportType === r.key && { color: '#FFFFFF' }]}>
                {r.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <Text style={styles.label}>Date Range Filter</Text>
        <View style={styles.row}>
          {['today', 'this_week', 'this_month', 'previous_month', 'this_year', 'all', 'custom'].map(
            (p) => (
              <TouchableOpacity
                key={p}
                style={[styles.chip, preset === p && styles.chipActive]}
                onPress={() => setPreset(p)}
              >
                <Text style={[styles.chipText, preset === p && { color: '#FFFFFF' }]}>
                  {p.replace('_', ' ').toUpperCase()}
                </Text>
              </TouchableOpacity>
            ),
          )}
        </View>

        {preset === 'custom' ? (
          <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>
            <TextInput
              style={styles.input}
              value={startDate}
              onChangeText={setStartDate}
              placeholder="Start YYYY-MM-DD"
            />
            <TextInput
              style={styles.input}
              value={endDate}
              onChangeText={setEndDate}
              placeholder="End YYYY-MM-DD"
            />
          </View>
        ) : null}

        <Text style={styles.label}>Payment Mode Filter</Text>
        <View style={styles.row}>
          {['', 'CASH', 'UPI', 'BANK_TRANSFER', 'DEBIT_CARD', 'CREDIT_CARD'].map((m) => (
            <TouchableOpacity
              key={m || 'ALL'}
              style={[styles.chip, paymentMethod === m && styles.chipActive]}
              onPress={() => setPaymentMethod(m)}
            >
              <Text style={[styles.chipText, paymentMethod === m && { color: '#FFFFFF' }]}>
                {m || 'ALL MODES'}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {(categoriesQuery.data ?? []).length > 0 ? (
          <>
            <Text style={styles.label}>Category Filter (Optional)</Text>
            <View style={styles.row}>
              {(categoriesQuery.data ?? []).map((cat) => (
                <TouchableOpacity
                  key={cat.id}
                  style={[styles.chip, categoryId === cat.id && styles.chipActive]}
                  onPress={() => setCategoryId(categoryId === cat.id ? '' : cat.id)}
                >
                  <Text style={[styles.chipText, categoryId === cat.id && { color: '#FFFFFF' }]}>
                    {cat.name}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </>
        ) : null}

        <Text style={styles.label}>Search Keyword (Optional)</Text>
        <TextInput
          style={styles.input}
          value={search}
          onChangeText={setSearch}
          placeholder="Filter description / counterparty..."
        />

        <Text style={styles.label}>Select Export Format</Text>
        <View style={styles.row}>
          {(['pdf', 'xlsx', 'csv'] as const).map((f) => (
            <TouchableOpacity
              key={f}
              style={[styles.chip, format === f && styles.chipActive]}
              onPress={() => setFormat(f)}
            >
              <Text style={[styles.chipText, format === f && { color: '#FFFFFF' }]}>
                {f.toUpperCase()}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {statusMsg ? <Text style={styles.status}>{statusMsg}</Text> : null}

        <View style={{ marginTop: SPACING.lg }}>
          <AccessibleButton
            title={`Generate & Share ${format.toUpperCase()}`}
            icon="download"
            loading={loading}
            onPress={handleExport}
          />
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.background },
  content: { padding: SPACING.md, paddingBottom: 40 },
  label: { ...TYPOGRAPHY.bodyLarge, fontWeight: '700', marginTop: SPACING.md, marginBottom: 8 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
  },
  chipActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  chipText: { fontWeight: '700', fontSize: 13 },
  input: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    minHeight: 46,
    fontSize: 15,
  },
  status: { marginTop: 16, fontWeight: '700', color: COLORS.primary },
});
