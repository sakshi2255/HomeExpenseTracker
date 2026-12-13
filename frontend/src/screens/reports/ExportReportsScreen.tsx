import React, { useState } from 'react';
import { Platform, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { API_BASE_URL } from '../../config/api.config';
import { tokenStorage } from '../../services/storage.service';
import { useCategories, usePaymentSources } from '../../hooks/useMasterData';
import { COLORS, SPACING, TYPOGRAPHY } from '../../theme/theme';
import { HeaderBar } from '../../components/navigation/HeaderBar';
import { DropdownOption, DropdownPicker } from '../../components/common/DropdownPicker';
import { AccessibleButton } from '../../components/common/StateComponents';
import { RootStackParamList } from '../../navigation/types';

type Props = NativeStackScreenProps<RootStackParamList, 'ExportReports'>;

const REPORT_TYPE_OPTIONS: DropdownOption[] = [
  { value: 'passbook', label: 'All Transactions (Passbook Table)', icon: 'table-large' },
  { value: 'home_expenses', label: 'Home Expenses', icon: 'home-analytics' },
  { value: 'personal_expenses', label: 'Personal Expenses', icon: 'account-cash' },
  { value: 'category', label: 'Category Summary', icon: 'shape' },
  { value: 'member', label: 'Member Contributions', icon: 'account-group' },
  { value: 'debt', label: 'Debt Summary', icon: 'handshake' },
];

const PRESET_OPTIONS: DropdownOption[] = [
  { value: 'today', label: 'Today' },
  { value: 'this_week', label: 'This Week' },
  { value: 'this_month', label: 'This Month' },
  { value: 'previous_month', label: 'Previous Month' },
  { value: 'this_year', label: 'This Year' },
  { value: 'all', label: 'All Time' },
  { value: 'custom', label: 'Custom Date Range' },
];

const ENTRY_TYPE_OPTIONS: DropdownOption[] = [
  { value: 'ALL', label: 'All Entry Types' },
  { value: 'HOME_EXPENSE', label: 'Home Expense' },
  { value: 'PERSONAL_EXPENSE', label: 'Personal Expense' },
  { value: 'SALARY_CREDIT', label: 'Salary Credit' },
  { value: 'DEBT', label: 'Money Lent / Borrowed' },
  { value: 'DEBT_REPAYMENT', label: 'Debt Repayment' },
  { value: 'CASH_TX', label: 'Cash Ledger Entry' },
  { value: 'TRANSFER', label: 'Bank / Cash Transfer' },
];

const METHOD_OPTIONS: DropdownOption[] = [
  { value: '', label: 'All Payment Modes' },
  { value: 'CASH', label: 'Cash' },
  { value: 'UPI', label: 'UPI' },
  { value: 'BANK_TRANSFER', label: 'Bank Transfer' },
  { value: 'DEBIT_CARD', label: 'Debit Card' },
  { value: 'CREDIT_CARD', label: 'Credit Card' },
];

const FORMAT_OPTIONS: DropdownOption[] = [
  { value: 'pdf', label: 'PDF (Formatted Passbook Table)', icon: 'file-pdf-box' },
  { value: 'xlsx', label: 'Excel Spreadsheet (.xlsx)', icon: 'microsoft-excel' },
  { value: 'csv', label: 'CSV (.csv)', icon: 'file-delimited' },
];

export function ExportReportsScreen({ navigation }: Props) {
  const [format, setFormat] = useState<'pdf' | 'xlsx' | 'csv'>('pdf');
  const [reportType, setReportType] = useState<
    'passbook' | 'home_expenses' | 'personal_expenses' | 'category' | 'member' | 'debt'
  >('passbook');
  const [preset, setPreset] = useState('this_month');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [entryType, setEntryType] = useState('ALL');
  const [paymentMethod, setPaymentMethod] = useState('');
  const [paymentSourceId, setPaymentSourceId] = useState<number | null>(null);
  const [categoryId, setCategoryId] = useState<number | null>(null);
  const [search, setSearch] = useState('');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const categoriesQuery = useCategories();
  const sourcesQuery = usePaymentSources();

  const categoryOptions: DropdownOption[] = [
    { value: '', label: 'All Categories' },
    ...(categoriesQuery.data ?? []).map((c) => ({
      value: String(c.id),
      label: c.parent?.name ? `${c.parent.name} → ${c.name}` : c.name,
      icon: c.icon,
      color: c.color,
    })),
  ];

  const sourceOptions: DropdownOption[] = [
    { value: '', label: 'All UPI / Bank Accounts' },
    ...(sourcesQuery.data ?? []).map((s) => ({
      value: String(s.id),
      label: s.nickname,
      subtitle: `${s.type} • ${s.provider}`,
    })),
  ];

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
        ...(reportType === 'passbook' ? { entryType } : {}),
        ...(paymentMethod ? { paymentMethod } : {}),
        ...(paymentSourceId ? { paymentSourceId: String(paymentSourceId) } : {}),
        ...(categoryId ? { categoryId: String(categoryId) } : {}),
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
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <DropdownPicker
          label="Report Type"
          options={REPORT_TYPE_OPTIONS}
          selectedValue={reportType}
          searchable={false}
          onSelect={(val) => val && setReportType(val as typeof reportType)}
        />

        <DropdownPicker
          label="Export Format"
          options={FORMAT_OPTIONS}
          selectedValue={format}
          searchable={false}
          onSelect={(val) => val && setFormat(val as typeof format)}
        />

        <DropdownPicker
          label="Date Range Filter"
          options={PRESET_OPTIONS}
          selectedValue={preset}
          searchable={false}
          onSelect={(val) => setPreset(val ?? 'this_month')}
        />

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

        {reportType === 'passbook' ? (
          <DropdownPicker
            label="Transaction Entry Type"
            options={ENTRY_TYPE_OPTIONS}
            selectedValue={entryType}
            searchable={false}
            onSelect={(val) => setEntryType(val ?? 'ALL')}
          />
        ) : null}

        <DropdownPicker
          label="Payment Mode Filter"
          options={METHOD_OPTIONS}
          selectedValue={paymentMethod}
          searchable={false}
          onSelect={(val) => setPaymentMethod(val ?? '')}
        />

        <DropdownPicker
          label="UPI / Bank Account Filter (Optional)"
          options={sourceOptions}
          selectedValue={paymentSourceId ? String(paymentSourceId) : ''}
          onSelect={(val) => setPaymentSourceId(val ? Number(val) : null)}
        />

        <DropdownPicker
          label="Category Filter (Optional)"
          options={categoryOptions}
          selectedValue={categoryId ? String(categoryId) : ''}
          onSelect={(val) => setCategoryId(val ? Number(val) : null)}
        />

        <Text style={styles.label}>Search Keyword (Optional)</Text>
        <TextInput
          style={styles.input}
          value={search}
          onChangeText={setSearch}
          placeholder="Filter description / counterparty..."
        />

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
  input: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    minHeight: 48,
    fontSize: 15,
  },
  status: { marginTop: 16, fontWeight: '700', color: COLORS.primary },
});
