import React, { useState } from 'react';
import {
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { API_BASE_URL } from '../../config/api.config';
import { reportsApi } from '../../services/api.service';
import { extractApiErrorMessage } from '../../services/apiClient';
import { tokenStorage } from '../../services/storage.service';
import { useCategories, usePaymentSources } from '../../hooks/useMasterData';
import { COLORS, SPACING } from '../../theme/theme';
import { formatINR, formatShortDate } from '../../utils/formatters';
import { HeaderBar } from '../../components/navigation/HeaderBar';
import { DropdownOption, DropdownPicker } from '../../components/common/DropdownPicker';
import {
  EmptyState,
  ErrorState,
  LoadingState,
} from '../../components/common/StateComponents';
import { RootStackParamList } from '../../navigation/types';

type Props = NativeStackScreenProps<RootStackParamList, 'Passbook'>;

const PRESET_OPTIONS: DropdownOption[] = [
  { value: 'today', label: 'Today' },
  { value: 'this_week', label: 'This Week' },
  { value: 'this_month', label: 'This Month' },
  { value: 'previous_month', label: 'Last Month' },
  { value: 'this_year', label: 'This Year' },
  { value: 'all', label: 'All Time' },
  { value: 'custom', label: 'Custom Date Range' },
];

const TYPE_OPTIONS: DropdownOption[] = [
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
  { value: 'OTHER', label: 'Other' },
];

export function PassbookScreen({ navigation }: Props) {
  const [preset, setPreset] = useState('this_month');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [entryType, setEntryType] = useState('ALL');
  const [paymentMethod, setPaymentMethod] = useState('');
  const [paymentSourceId, setPaymentSourceId] = useState<number | null>(null);
  const [categoryId, setCategoryId] = useState<number | null>(null);
  const [search, setSearch] = useState('');
  const [minAmount, setMinAmount] = useState('');
  const [maxAmount, setMaxAmount] = useState('');
  const [sortOrder, setSortOrder] = useState<'desc' | 'asc'>('desc');
  const [exportStatus, setExportStatus] = useState<string | null>(null);
  const [showFilters, setShowFilters] = useState(true);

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

  const buildQueryParams = () => ({
    preset,
    ...(preset === 'custom' && startDate ? { startDate } : {}),
    ...(preset === 'custom' && endDate ? { endDate } : {}),
    entryType,
    ...(paymentMethod ? { paymentMethod } : {}),
    ...(paymentSourceId ? { paymentSourceId } : {}),
    ...(categoryId ? { categoryId } : {}),
    ...(search.trim() ? { search: search.trim() } : {}),
    ...(minAmount ? { minAmount: Number(minAmount) } : {}),
    ...(maxAmount ? { maxAmount: Number(maxAmount) } : {}),
    sortOrder,
  });

  const passbookQuery = useQuery({
    queryKey: [
      'passbook',
      preset,
      startDate,
      endDate,
      entryType,
      paymentMethod,
      paymentSourceId,
      categoryId,
      search,
      minAmount,
      maxAmount,
      sortOrder,
    ],
    queryFn: () => reportsApi.getPassbook(buildQueryParams()),
  });

  const handleExport = async (format: 'pdf' | 'xlsx' | 'csv') => {
    try {
      setExportStatus(`Exporting ${format.toUpperCase()}...`);
      const token = await tokenStorage.getAccessToken();
      const params = new URLSearchParams({
        format,
        reportType: 'passbook',
        ...Object.fromEntries(
          Object.entries(buildQueryParams()).map(([k, v]) => [k, String(v)]),
        ),
      });
      const url = `${API_BASE_URL}/reports/export?${params.toString()}`;

      if (Platform.OS === 'web') {
        const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
        if (!res.ok) throw new Error('Export failed');
        const blob = await res.blob();
        const blobUrl = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = blobUrl;
        a.download = `family_passbook.${format}`;
        a.click();
        setExportStatus(`Downloaded family_passbook.${format}`);
      } else {
        const fileUri = `${FileSystem.documentDirectory}family_passbook.${format}`;
        const downloaded = await FileSystem.downloadAsync(url, fileUri, {
          headers: { Authorization: `Bearer ${token ?? ''}` },
        });
        if (await Sharing.isAvailableAsync()) {
          await Sharing.shareAsync(downloaded.uri);
        }
        setExportStatus(`Exported ${format.toUpperCase()} ready to share`);
      }
    } catch (err) {
      setExportStatus(err instanceof Error ? err.message : 'Export failed');
    }
  };

  const rows = passbookQuery.data?.rows ?? [];
  const summary = passbookQuery.data?.summary;

  return (
    <View style={styles.screen}>
      <HeaderBar
        title="Passbook & Ledger"
        subtitle="Tabular Transaction Statement"
        onBack={() => navigation.goBack()}
        rightAction={
          <TouchableOpacity
            onPress={() => setShowFilters((s) => !s)}
            style={styles.filterToggleBtn}
          >
            <MaterialCommunityIcons
              name={showFilters ? 'filter-minus' : 'filter-plus'}
              size={20}
              color="#FFFFFF"
            />
          </TouchableOpacity>
        }
      />

      {showFilters ? (
        <ScrollView style={styles.filterScroll} contentContainerStyle={styles.filterPanel}>
          <View style={styles.searchRow}>
            <MaterialCommunityIcons name="magnify" size={20} color={COLORS.textMuted} />
            <TextInput
              style={styles.searchInput}
              value={search}
              onChangeText={setSearch}
              placeholder="Search particulars, category, member..."
              placeholderTextColor={COLORS.textMuted}
            />
            <TouchableOpacity
              onPress={() => setSortOrder((s) => (s === 'desc' ? 'asc' : 'desc'))}
            >
              <MaterialCommunityIcons
                name={sortOrder === 'desc' ? 'sort-calendar-descending' : 'sort-calendar-ascending'}
                size={22}
                color={COLORS.primary}
              />
            </TouchableOpacity>
          </View>

          <View style={styles.twoCol}>
            <View style={{ flex: 1 }}>
              <DropdownPicker
                label="Date Range"
                options={PRESET_OPTIONS}
                selectedValue={preset}
                searchable={false}
                onSelect={(val) => setPreset(val ?? 'this_month')}
              />
            </View>
            <View style={{ flex: 1 }}>
              <DropdownPicker
                label="Entry Type"
                options={TYPE_OPTIONS}
                selectedValue={entryType}
                searchable={false}
                onSelect={(val) => setEntryType(val ?? 'ALL')}
              />
            </View>
          </View>

          {preset === 'custom' ? (
            <View style={styles.twoCol}>
              <TextInput
                style={styles.smallInput}
                value={startDate}
                onChangeText={setStartDate}
                placeholder="Start YYYY-MM-DD"
              />
              <TextInput
                style={styles.smallInput}
                value={endDate}
                onChangeText={setEndDate}
                placeholder="End YYYY-MM-DD"
              />
            </View>
          ) : null}

          <View style={styles.twoCol}>
            <View style={{ flex: 1 }}>
              <DropdownPicker
                label="Payment Mode"
                options={METHOD_OPTIONS}
                selectedValue={paymentMethod}
                searchable={false}
                onSelect={(val) => setPaymentMethod(val ?? '')}
              />
            </View>
            <View style={{ flex: 1 }}>
              <DropdownPicker
                label="UPI / Bank Account"
                options={sourceOptions}
                selectedValue={paymentSourceId ? String(paymentSourceId) : ''}
                onSelect={(val) => setPaymentSourceId(val ? Number(val) : null)}
              />
            </View>
          </View>

          <DropdownPicker
            label="Category"
            options={categoryOptions}
            selectedValue={categoryId ? String(categoryId) : ''}
            onSelect={(val) => setCategoryId(val ? Number(val) : null)}
          />

          <View style={styles.twoCol}>
            <TextInput
              style={styles.smallInput}
              value={minAmount}
              onChangeText={setMinAmount}
              keyboardType="decimal-pad"
              placeholder="Min ₹"
            />
            <TextInput
              style={styles.smallInput}
              value={maxAmount}
              onChangeText={setMaxAmount}
              keyboardType="decimal-pad"
              placeholder="Max ₹"
            />
          </View>
        </ScrollView>
      ) : null}

      <View style={styles.exportBar}>
        <Text style={styles.summaryLabel}>
          Rows: {summary?.count ?? 0} | Dr: {formatINR(summary?.totalDebit)} | Cr:{' '}
          {formatINR(summary?.totalCredit)}
        </Text>
        <View style={styles.exportBtns}>
          {(['pdf', 'xlsx', 'csv'] as const).map((fmt) => (
            <TouchableOpacity
              key={fmt}
              style={styles.exportPill}
              onPress={() => handleExport(fmt)}
            >
              <Text style={styles.exportPillText}>{fmt.toUpperCase()}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>
      {exportStatus ? <Text style={styles.exportStatus}>{exportStatus}</Text> : null}

      {passbookQuery.isLoading ? (
        <LoadingState />
      ) : passbookQuery.error ? (
        <ErrorState
          message={extractApiErrorMessage(passbookQuery.error)}
          onRetry={passbookQuery.refetch}
        />
      ) : rows.length === 0 ? (
        <EmptyState
          title="No transactions match filters"
          subtitle="Try adjusting date range, type, or search criteria."
        />
      ) : (
        <ScrollView horizontal showsHorizontalScrollIndicator>
          <View>
            {/* Passbook Table Header */}
            <View style={styles.tableHeader}>
              <Text style={[styles.th, styles.colDate]}>Date</Text>
              <Text style={[styles.th, styles.colType]}>Type</Text>
              <Text style={[styles.th, styles.colDesc]}>Particulars</Text>
              <Text style={[styles.th, styles.colCat]}>Category</Text>
              <Text style={[styles.th, styles.colMode]}>Mode / Account</Text>
              <Text style={[styles.th, styles.colMember]}>Member</Text>
              <Text style={[styles.th, styles.colAmt]}>Debit (Dr ₹)</Text>
              <Text style={[styles.th, styles.colAmt]}>Credit (Cr ₹)</Text>
              <Text style={[styles.th, styles.colAmt]}>Net (₹)</Text>
            </View>

            <ScrollView>
              {rows.map((row, idx) => (
                <View
                  key={row.id}
                  style={[styles.tableRow, idx % 2 === 1 && styles.tableRowAlt]}
                >
                  <Text style={[styles.td, styles.colDate]}>{formatShortDate(row.date)}</Text>
                  <Text style={[styles.td, styles.colType]}>{row.entryType.replace('_', ' ')}</Text>
                  <Text style={[styles.td, styles.colDesc]} numberOfLines={2}>
                    {row.particulars}
                  </Text>
                  <Text style={[styles.td, styles.colCat]} numberOfLines={1}>
                    {row.category}
                  </Text>
                  <Text style={[styles.td, styles.colMode]} numberOfLines={1}>
                    {row.paymentMethod}
                    {row.paymentSource && row.paymentSource !== '-' ? ` (${row.paymentSource})` : ''}
                  </Text>
                  <Text style={[styles.td, styles.colMember]} numberOfLines={1}>
                    {row.memberName}
                  </Text>
                  <Text style={[styles.td, styles.colAmt, { color: COLORS.error, fontWeight: '700' }]}>
                    {row.debit > 0 ? formatINR(row.debit) : '-'}
                  </Text>
                  <Text style={[styles.td, styles.colAmt, { color: COLORS.success, fontWeight: '700' }]}>
                    {row.credit > 0 ? formatINR(row.credit) : '-'}
                  </Text>
                  <Text style={[styles.td, styles.colAmt, { fontWeight: '800', color: COLORS.secondary }]}>
                    {formatINR(row.runningBalance)}
                  </Text>
                </View>
              ))}

              {/* Totals Footer Row */}
              <View style={styles.tableFooter}>
                <Text style={[styles.tf, styles.colDate]}>TOTAL</Text>
                <Text style={[styles.tf, styles.colType]}>{summary?.count ?? 0} rows</Text>
                <Text style={[styles.tf, styles.colDesc]}>Filtered Statement Summary</Text>
                <Text style={[styles.tf, styles.colCat]} />
                <Text style={[styles.tf, styles.colMode]} />
                <Text style={[styles.tf, styles.colMember]} />
                <Text style={[styles.tf, styles.colAmt, { color: '#FCA5A5' }]}>
                  {formatINR(summary?.totalDebit)}
                </Text>
                <Text style={[styles.tf, styles.colAmt, { color: '#86EFAC' }]}>
                  {formatINR(summary?.totalCredit)}
                </Text>
                <Text style={[styles.tf, styles.colAmt, { color: '#5EEAD4' }]}>
                  {formatINR(summary?.netFlow)}
                </Text>
              </View>
            </ScrollView>
          </View>
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.background },
  filterToggleBtn: {
    backgroundColor: 'rgba(255,255,255,0.18)',
    padding: 6,
    borderRadius: 8,
  },
  filterScroll: {
    maxHeight: 300,
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  filterPanel: {
    padding: SPACING.sm,
    gap: 8,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surfaceVariant,
    borderRadius: 10,
    paddingHorizontal: 10,
    minHeight: 42,
    gap: 8,
  },
  searchInput: { flex: 1, fontSize: 14, color: COLORS.textPrimary },
  twoCol: { flexDirection: 'row', gap: 8 },
  smallInput: {
    flex: 1,
    backgroundColor: COLORS.surfaceVariant,
    borderRadius: 8,
    paddingHorizontal: 10,
    minHeight: 38,
    fontSize: 13,
  },
  exportBar: {
    backgroundColor: COLORS.primaryLight,
    paddingHorizontal: SPACING.md,
    paddingVertical: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 8,
  },
  summaryLabel: { fontSize: 12, fontWeight: '800', color: COLORS.secondary },
  exportBtns: { flexDirection: 'row', gap: 6 },
  exportPill: {
    backgroundColor: COLORS.secondary,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 6,
  },
  exportPillText: { color: '#FFFFFF', fontSize: 11, fontWeight: '800' },
  exportStatus: {
    backgroundColor: COLORS.surface,
    paddingHorizontal: SPACING.md,
    paddingVertical: 4,
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.primary,
  },
  tableHeader: {
    flexDirection: 'row',
    backgroundColor: COLORS.secondary,
    paddingVertical: 10,
    paddingHorizontal: 8,
  },
  th: { color: '#FFFFFF', fontSize: 12, fontWeight: '800', paddingHorizontal: 6 },
  tableRow: {
    flexDirection: 'row',
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    paddingVertical: 10,
    paddingHorizontal: 8,
    alignItems: 'center',
  },
  tableRowAlt: { backgroundColor: '#F8FAFC' },
  td: { fontSize: 13, color: COLORS.textPrimary, paddingHorizontal: 6 },
  tableFooter: {
    flexDirection: 'row',
    backgroundColor: COLORS.secondaryLight,
    paddingVertical: 12,
    paddingHorizontal: 8,
  },
  tf: { color: '#FFFFFF', fontSize: 13, fontWeight: '800', paddingHorizontal: 6 },
  colDate: { width: 96 },
  colType: { width: 120 },
  colDesc: { width: 200 },
  colCat: { width: 120 },
  colMode: { width: 145 },
  colMember: { width: 100 },
  colAmt: { width: 110, textAlign: 'right' },
});
