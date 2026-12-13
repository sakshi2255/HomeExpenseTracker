import React, { useMemo, useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { COLORS, SPACING, TYPOGRAPHY } from '../../theme/theme';
import {
  CategoryFieldDefinition,
  CategoryScope,
  ExpenseCategory,
  PaymentMethod,
  PaymentSource,
} from '../../types/models';
import { AccessibleButton } from '../common/StateComponents';
import { DropdownOption, DropdownPicker } from '../common/DropdownPicker';
import { QuickCategoryModal } from '../modals/QuickCategoryModal';
import { QuickPaymentSourceModal } from '../modals/QuickPaymentSourceModal';
import { useLanguage } from '../../context/LanguageContext';

const expenseFormSchema = z.object({
  amount: z
    .string()
    .min(1, 'Amount is required')
    .refine((v) => !Number.isNaN(Number(v)) && Number(v) > 0, 'Amount must be greater than zero'),
  categoryId: z.number().int().positive('Please select a category'),
  subcategoryId: z.number().int().positive().nullable().optional(),
  description: z.string().max(255).optional().default(''),
  expenseDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD format'),
  paymentMethod: z.enum(['CASH', 'UPI', 'BANK_TRANSFER', 'DEBIT_CARD', 'CREDIT_CARD', 'OTHER']),
  paymentSourceId: z.number().int().positive().nullable().optional(),
  notes: z.string().optional(),
  isPrivate: z.boolean().optional(),
});

export type ExpenseFormValues = z.infer<typeof expenseFormSchema> & {
  customFields?: Record<string, string>;
  saveNewFieldsToCategory?: Array<{ key: string; label: string; type: 'text' }>;
};

const PAYMENT_METHOD_OPTIONS: DropdownOption[] = [
  { value: 'CASH', label: 'Cash', icon: 'cash', color: '#16A34A' },
  { value: 'UPI', label: 'UPI (GPay / PhonePe / Paytm)', icon: 'qrcode-scan', color: '#0284C7' },
  { value: 'BANK_TRANSFER', label: 'Bank Transfer / NEFT / IMPS', icon: 'bank', color: '#4F46E5' },
  { value: 'DEBIT_CARD', label: 'Debit Card', icon: 'credit-card-outline', color: '#0D9488' },
  { value: 'CREDIT_CARD', label: 'Credit Card', icon: 'credit-card', color: '#7C3AED' },
  { value: 'OTHER', label: 'Other', icon: 'dots-horizontal-circle', color: '#64748B' },
];

export function ExpenseForm({
  categories,
  paymentSources,
  defaultValues,
  categoryScope = 'HOME',
  showPrivacyToggle = false,
  submitLabel,
  isSubmitting = false,
  onSubmit,
}: {
  categories: ExpenseCategory[];
  paymentSources: PaymentSource[];
  defaultValues?: Partial<Omit<ExpenseFormValues, 'customFields'>> & {
    customFields?: Record<string, string | number | boolean | null> | null;
  };
  categoryScope?: CategoryScope;
  showPrivacyToggle?: boolean;
  submitLabel: string;
  isSubmitting?: boolean;
  onSubmit: (values: ExpenseFormValues) => void;
}) {
  const { language, t } = useLanguage();
  const todayStr = new Date().toISOString().slice(0, 10);

  const parentCategories = useMemo(
    () => categories.filter((c) => !c.parentId),
    [categories],
  );

  const {
    control,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<z.infer<typeof expenseFormSchema>>({
    resolver: zodResolver(expenseFormSchema),
    defaultValues: {
      amount: defaultValues?.amount ?? '',
      categoryId: defaultValues?.categoryId ?? parentCategories[0]?.id ?? 0,
      subcategoryId: defaultValues?.subcategoryId ?? null,
      description: defaultValues?.description ?? '',
      expenseDate: defaultValues?.expenseDate ?? todayStr,
      paymentMethod: (defaultValues?.paymentMethod as PaymentMethod) ?? 'UPI',
      paymentSourceId: defaultValues?.paymentSourceId ?? null,
      notes: defaultValues?.notes ?? '',
      isPrivate: defaultValues?.isPrivate ?? true,
    },
  });

  const selectedCategoryId = watch('categoryId');
  const selectedSubcategoryId = watch('subcategoryId');
  const selectedMethod = watch('paymentMethod');

  const subcategories = useMemo(
    () => categories.filter((c) => c.parentId === selectedCategoryId),
    [categories, selectedCategoryId],
  );

  const selectedParent = parentCategories.find((c) => c.id === selectedCategoryId);
  const selectedSub = subcategories.find((c) => c.id === selectedSubcategoryId);

  const activeFieldDefs: CategoryFieldDefinition[] = useMemo(() => {
    if (selectedSub?.fieldSchema && selectedSub.fieldSchema.length > 0) {
      return selectedSub.fieldSchema;
    }
    if (selectedParent?.fieldSchema && selectedParent.fieldSchema.length > 0) {
      return selectedParent.fieldSchema;
    }
    return [];
  }, [selectedParent, selectedSub]);

  const [customFieldValues, setCustomFieldValues] = useState<Record<string, string>>(() => {
    const init: Record<string, string> = {};
    if (defaultValues?.customFields) {
      for (const [k, v] of Object.entries(defaultValues.customFields)) {
        if (v !== null && v !== undefined) init[k] = String(v);
      }
    }
    return init;
  });

  const [adHocFields, setAdHocFields] = useState<Array<{ key: string; label: string }>>([]);
  const [newFieldLabel, setNewFieldLabel] = useState('');
  const [newFieldValue, setNewFieldValue] = useState('');
  const [saveNewFields, setSaveNewFields] = useState(true);

  const [showAddCategoryModal, setShowAddCategoryModal] = useState(false);
  const [addSubForParent, setAddSubForParent] = useState<ExpenseCategory | null>(null);
  const [showAddSourceModal, setShowAddSourceModal] = useState(false);

  const categoryDropdownOptions: DropdownOption[] = parentCategories.map((c) => ({
    value: String(c.id),
    label: language === 'gu' && c.nameGu ? `${c.nameGu} (${c.name})` : c.name,
    subtitle: categories.some((sub) => sub.parentId === c.id) ? 'Has subcategories' : undefined,
    icon: c.icon,
    color: c.color,
  }));

  const subcategoryDropdownOptions: DropdownOption[] = subcategories.map((s) => ({
    value: String(s.id),
    label: language === 'gu' && s.nameGu ? `${s.nameGu} (${s.name})` : s.name,
    icon: s.icon,
    color: s.color,
  }));

  const paymentSourceOptions: DropdownOption[] = paymentSources.map((src) => ({
    value: String(src.id),
    label: `${src.nickname}${src.lastFourDigits ? ` ••${src.lastFourDigits}` : ''}`,
    subtitle: `${src.type} • ${src.provider} • Bal: ₹${Number(src.currentBalance ?? 0).toFixed(0)}`,
    icon: src.type === 'CASH' ? 'cash' : src.type === 'UPI' ? 'qrcode' : 'bank',
    color: COLORS.secondary,
  }));

  const handleAddAdHocField = () => {
    if (!newFieldLabel.trim()) return;
    const label = newFieldLabel.trim();
    const key = label.toLowerCase().replace(/[^a-z0-9]+/g, '_') || `custom_${Date.now()}`;
    if (!adHocFields.some((f) => f.key === key)) {
      setAdHocFields((prev) => [...prev, { key, label }]);
    }
    if (newFieldValue.trim()) {
      setCustomFieldValues((prev) => ({ ...prev, [label]: newFieldValue.trim() }));
    }
    setNewFieldLabel('');
    setNewFieldValue('');
  };

  const handleFinalSubmit = (formValues: z.infer<typeof expenseFormSchema>) => {
    const cleanedCustomFields: Record<string, string> = {};
    for (const def of activeFieldDefs) {
      const val = customFieldValues[def.label] ?? customFieldValues[def.key];
      if (val && val.trim()) cleanedCustomFields[def.label] = val.trim();
    }
    for (const f of adHocFields) {
      const val = customFieldValues[f.label] ?? customFieldValues[f.key];
      if (val && val.trim()) cleanedCustomFields[f.label] = val.trim();
    }
    for (const [k, v] of Object.entries(customFieldValues)) {
      if (v && v.trim() && !cleanedCustomFields[k]) {
        cleanedCustomFields[k] = v.trim();
      }
    }

    onSubmit({
      ...formValues,
      ...(Object.keys(cleanedCustomFields).length > 0
        ? { customFields: cleanedCustomFields }
        : {}),
      ...(saveNewFields && adHocFields.length > 0
        ? {
            saveNewFieldsToCategory: adHocFields.map((f) => ({
              key: f.key,
              label: f.label,
              type: 'text',
            })),
          }
        : {}),
    });
  };

  return (
    <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
      {/* STEP 1: CATEGORY DROPDOWN */}
      <Controller
        control={control}
        name="categoryId"
        render={({ field: { value, onChange } }) => (
          <DropdownPicker
            label={`1. ${t('category')} *`}
            placeholder="Choose expense category..."
            options={categoryDropdownOptions}
            selectedValue={value ? String(value) : null}
            onSelect={(val) => {
              onChange(val ? Number(val) : 0);
              setValue('subcategoryId', null);
            }}
            addNewLabel="+ Other / Add New Category"
            onAddNew={() => {
              setAddSubForParent(null);
              setShowAddCategoryModal(true);
            }}
          />
        )}
      />
      {errors.categoryId ? <Text style={styles.errorText}>{errors.categoryId.message}</Text> : null}

      {/* STEP 2: SUBCATEGORY DROPDOWN */}
      {selectedCategoryId && (subcategories.length > 0 || selectedParent) ? (
        <Controller
          control={control}
          name="subcategoryId"
          render={({ field: { value, onChange } }) => (
            <DropdownPicker
              label="Subcategory / Type (Optional)"
              placeholder={
                subcategories.length > 0
                  ? 'Select specific type (e.g. Phone, Car, Dinner)...'
                  : 'No subcategories yet (optional)'
              }
              options={subcategoryDropdownOptions}
              selectedValue={value ? String(value) : null}
              allowClear
              onSelect={(val) => onChange(val ? Number(val) : null)}
              addNewLabel={`+ Add Subcategory under ${selectedParent?.name ?? ''}`}
              onAddNew={() => {
                if (selectedParent) {
                  setAddSubForParent(selectedParent);
                  setShowAddCategoryModal(true);
                }
              }}
            />
          )}
        />
      ) : null}

      {/* STEP 3: AMOUNT & DATE */}
      <Text style={styles.label}>2. {t('amount')} *</Text>
      <Controller
        control={control}
        name="amount"
        render={({ field: { value, onChange } }) => (
          <TextInput
            style={styles.amountInput}
            value={value}
            onChangeText={onChange}
            keyboardType="decimal-pad"
            placeholder="0.00"
            placeholderTextColor={COLORS.textMuted}
          />
        )}
      />
      {errors.amount ? <Text style={styles.errorText}>{errors.amount.message}</Text> : null}

      <Text style={styles.label}>3. {t('date')} (YYYY-MM-DD) *</Text>
      <Controller
        control={control}
        name="expenseDate"
        render={({ field: { value, onChange } }) => (
          <TextInput
            style={styles.input}
            value={value}
            onChangeText={onChange}
            placeholder="2026-12-10"
            placeholderTextColor={COLORS.textMuted}
          />
        )}
      />
      {errors.expenseDate ? <Text style={styles.errorText}>{errors.expenseDate.message}</Text> : null}

      {/* STEP 4: PAYMENT METHOD & COMMON ONLINE ACCOUNT DROPDOWN */}
      <Controller
        control={control}
        name="paymentMethod"
        render={({ field: { value, onChange } }) => (
          <DropdownPicker
            label={`4. ${t('paymentMethod')} *`}
            options={PAYMENT_METHOD_OPTIONS}
            selectedValue={value}
            searchable={false}
            onSelect={(val) => val && onChange(val)}
          />
        )}
      />

      <Controller
        control={control}
        name="paymentSourceId"
        render={({ field: { value, onChange } }) => (
          <DropdownPicker
            label={
              selectedMethod === 'CASH'
                ? 'Cash Box / Source (Optional)'
                : 'Paid From Bank / UPI / Card Account (Optional)'
            }
            placeholder="Select which UPI / Bank / Card paid..."
            options={paymentSourceOptions}
            selectedValue={value ? String(value) : null}
            allowClear
            onSelect={(val) => onChange(val ? Number(val) : null)}
            addNewLabel="+ Add New UPI / Bank / Card Account"
            onAddNew={() => setShowAddSourceModal(true)}
          />
        )}
      />

      {/* STEP 5: CATEGORY-SPECIFIC OPTIONAL FIELDS + ADD CUSTOM FIELD */}
      <View style={styles.detailsSection}>
        <Text style={styles.detailsHeading}>
          {selectedSub?.name ?? selectedParent?.name ?? 'Category'} Details (All Optional)
        </Text>
        <Text style={styles.detailsSub}>
          Only Amount, Date, and Category are required. Fill extra details if helpful.
        </Text>

        {activeFieldDefs.map((fieldDef) => (
          <View key={fieldDef.key} style={{ marginTop: 10 }}>
            <Text style={styles.subFieldLabel}>{fieldDef.label}</Text>
            <TextInput
              style={styles.input}
              value={customFieldValues[fieldDef.label] ?? customFieldValues[fieldDef.key] ?? ''}
              onChangeText={(txt) =>
                setCustomFieldValues((prev) => ({ ...prev, [fieldDef.label]: txt }))
              }
              keyboardType={
                fieldDef.type === 'number'
                  ? 'decimal-pad'
                  : fieldDef.type === 'phone'
                    ? 'phone-pad'
                    : 'default'
              }
              placeholder={fieldDef.placeholder ?? `Enter ${fieldDef.label}`}
              placeholderTextColor={COLORS.textMuted}
            />
          </View>
        ))}

        {adHocFields.map((f) => (
          <View key={f.key} style={{ marginTop: 10 }}>
            <Text style={styles.subFieldLabel}>{f.label}</Text>
            <TextInput
              style={styles.input}
              value={customFieldValues[f.label] ?? ''}
              onChangeText={(txt) =>
                setCustomFieldValues((prev) => ({ ...prev, [f.label]: txt }))
              }
              placeholder={`Enter ${f.label}`}
            />
          </View>
        ))}

        <View style={styles.customFieldAdder}>
          <Text style={styles.adderTitle}>+ Add Your Own Custom Field</Text>
          <View style={styles.adderRow}>
            <TextInput
              style={[styles.input, { flex: 1 }]}
              value={newFieldLabel}
              onChangeText={setNewFieldLabel}
              placeholder="Field name (e.g. Plan / Meter)"
              placeholderTextColor={COLORS.textMuted}
            />
            <TextInput
              style={[styles.input, { flex: 1 }]}
              value={newFieldValue}
              onChangeText={setNewFieldValue}
              placeholder="Value"
              placeholderTextColor={COLORS.textMuted}
            />
          </View>
          <View style={styles.adderFooter}>
            <TouchableOpacity style={styles.saveCheckRow} onPress={() => setSaveNewFields((s) => !s)}>
              <MaterialCommunityIcons
                name={saveNewFields ? 'checkbox-marked' : 'checkbox-blank-outline'}
                size={22}
                color={COLORS.primary}
              />
              <Text style={styles.saveCheckText}>Save field for future entries</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.addBtnSmall} onPress={handleAddAdHocField}>
              <Text style={styles.addBtnSmallText}>Add Field</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>

      {/* DESCRIPTION & NOTES (OPTIONAL) */}
      <Text style={styles.label}>{t('description')} (Optional)</Text>
      <Controller
        control={control}
        name="description"
        render={({ field: { value, onChange } }) => (
          <TextInput
            style={styles.input}
            value={value}
            onChangeText={onChange}
            placeholder={`Defaults to ${selectedSub?.name ?? selectedParent?.name ?? 'Category name'}`}
            placeholderTextColor={COLORS.textMuted}
          />
        )}
      />

      {showPrivacyToggle ? (
        <View style={styles.switchRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.switchTitle}>Keep Expense Private</Text>
            <Text style={styles.switchHint}>Only you can view private personal expenses</Text>
          </View>
          <Controller
            control={control}
            name="isPrivate"
            render={({ field: { value, onChange } }) => (
              <Switch
                value={Boolean(value)}
                onValueChange={onChange}
                trackColor={{ true: COLORS.primary, false: COLORS.border }}
              />
            )}
          />
        </View>
      ) : null}

      <Text style={styles.label}>{t('notes')}</Text>
      <Controller
        control={control}
        name="notes"
        render={({ field: { value, onChange } }) => (
          <TextInput
            style={[styles.input, { minHeight: 74, textAlignVertical: 'top' }]}
            value={value ?? ''}
            onChangeText={onChange}
            multiline
            placeholder="Optional notes"
            placeholderTextColor={COLORS.textMuted}
          />
        )}
      />

      <View style={{ marginTop: SPACING.lg }}>
        <AccessibleButton
          title={submitLabel}
          icon="check-circle"
          loading={isSubmitting}
          onPress={handleSubmit(handleFinalSubmit)}
        />
      </View>

      <QuickCategoryModal
        visible={showAddCategoryModal}
        scope={categoryScope}
        parentId={addSubForParent?.id ?? null}
        parentName={addSubForParent?.name}
        onClose={() => setShowAddCategoryModal(false)}
        onCreated={(created) => {
          if (created.parentId) {
            setValue('categoryId', created.parentId);
            setValue('subcategoryId', created.id);
          } else {
            setValue('categoryId', created.id);
            setValue('subcategoryId', null);
          }
        }}
      />

      <QuickPaymentSourceModal
        visible={showAddSourceModal}
        onClose={() => setShowAddSourceModal(false)}
        onCreated={(created) => {
          setValue('paymentSourceId', created.id);
        }}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: SPACING.md, paddingBottom: 44 },
  label: { ...TYPOGRAPHY.bodyLarge, fontWeight: '700', marginTop: SPACING.md, marginBottom: 6 },
  amountInput: {
    backgroundColor: COLORS.surface,
    borderWidth: 2,
    borderColor: COLORS.primary,
    borderRadius: 12,
    padding: 16,
    fontSize: 28,
    fontWeight: '800',
    color: COLORS.secondary,
  },
  input: {
    backgroundColor: COLORS.surface,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
    color: COLORS.textPrimary,
    minHeight: 50,
  },
  detailsSection: {
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginTop: SPACING.md,
  },
  detailsHeading: { ...TYPOGRAPHY.h3, color: COLORS.primaryDark },
  detailsSub: { fontSize: 12, color: COLORS.textSecondary, marginTop: 2 },
  subFieldLabel: { fontSize: 14, fontWeight: '700', color: COLORS.textPrimary, marginBottom: 4 },
  customFieldAdder: {
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: COLORS.surfaceVariant,
    gap: 8,
  },
  adderTitle: { fontSize: 13, fontWeight: '800', color: COLORS.secondary },
  adderRow: { flexDirection: 'row', gap: 8 },
  adderFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  saveCheckRow: { flexDirection: 'row', alignItems: 'center', gap: 6, flex: 1 },
  saveCheckText: { fontSize: 12, fontWeight: '600', color: COLORS.textSecondary },
  addBtnSmall: {
    backgroundColor: COLORS.secondary,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
  },
  addBtnSmallText: { color: '#FFFFFF', fontWeight: '700', fontSize: 13 },
  errorText: { color: COLORS.error, fontSize: 13, marginTop: 4, fontWeight: '600' },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    padding: SPACING.md,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginTop: SPACING.md,
  },
  switchTitle: { fontSize: 16, fontWeight: '700', color: COLORS.textPrimary },
  switchHint: { fontSize: 13, color: COLORS.textSecondary, marginTop: 2 },
});
