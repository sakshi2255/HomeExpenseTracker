import React, { useState } from 'react';
import {
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { masterDataApi } from '../../services/api.service';
import { extractApiErrorMessage } from '../../services/apiClient';
import { COLORS, SPACING, TYPOGRAPHY } from '../../theme/theme';
import { CategoryFieldDefinition, CategoryScope, ExpenseCategory } from '../../types/models';
import { AccessibleButton } from '../common/StateComponents';

export const CATEGORY_ICON_CHOICES = [
  'receipt',
  'cart',
  'food',
  'coffee',
  'cellphone',
  'flash',
  'water',
  'fire',
  'television',
  'wifi',
  'gas-station',
  'car',
  'motorbike',
  'wallet',
  'bank-transfer',
  'package-variant-closed',
  'medical-bag',
  'shopping',
  'home-repair-service',
  'bus',
  'school',
  'gift',
];

export const CATEGORY_COLOR_SWATCHES = [
  '#0D9488',
  '#0284C7',
  '#2563EB',
  '#4F46E5',
  '#7C3AED',
  '#DB2777',
  '#E11D48',
  '#DC2626',
  '#EA580C',
  '#CA8A04',
  '#16A34A',
  '#475569',
];

function clampByte(n: number): number {
  if (Number.isNaN(n)) return 0;
  return Math.max(0, Math.min(255, Math.round(n)));
}

function rgbToHex(r: number, g: number, b: number): string {
  const toHex = (v: number) => clampByte(v).toString(16).padStart(2, '0').toUpperCase();
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

export function ColorPickerControl({
  color,
  onChange,
}: {
  color: string;
  onChange: (hex: string) => void;
}) {
  const [showCustomPicker, setShowCustomPicker] = useState(false);
  const cleanHex = /^#[0-9A-Fa-f]{6}$/.test(color) ? color : '#0D9488';
  const r = parseInt(cleanHex.slice(1, 3), 16);
  const g = parseInt(cleanHex.slice(3, 5), 16);
  const b = parseInt(cleanHex.slice(5, 7), 16);

  const adjustChannel = (channel: 'r' | 'g' | 'b', delta: number) => {
    const nextR = channel === 'r' ? r + delta : r;
    const nextG = channel === 'g' ? g + delta : g;
    const nextB = channel === 'b' ? b + delta : b;
    onChange(rgbToHex(nextR, nextG, nextB));
  };

  return (
    <View>
      <View style={styles.swatchGrid}>
        {CATEGORY_COLOR_SWATCHES.map((c) => (
          <TouchableOpacity
            key={c}
            style={[
              styles.colorDot,
              { backgroundColor: c },
              color.toUpperCase() === c.toUpperCase() && styles.colorDotSelected,
            ]}
            onPress={() => onChange(c)}
          />
        ))}
        <TouchableOpacity
          style={styles.customColorBtn}
          onPress={() => setShowCustomPicker((s) => !s)}
        >
          <MaterialCommunityIcons name="palette" size={20} color={COLORS.primary} />
          <Text style={styles.customColorBtnText}>Picker</Text>
        </TouchableOpacity>
      </View>

      {showCustomPicker ? (
        <View style={styles.pickerBox}>
          <View style={styles.previewRow}>
            <View style={[styles.previewCircle, { backgroundColor: cleanHex }]} />
            <TextInput
              style={styles.hexInput}
              value={color}
              onChangeText={(txt) => onChange(txt.startsWith('#') ? txt : `#${txt}`)}
              maxLength={7}
              autoCapitalize="characters"
              placeholder="#0D9488"
            />
          </View>
          {(
            [
              { ch: 'r' as const, label: 'Red', val: r, tint: '#DC2626' },
              { ch: 'g' as const, label: 'Green', val: g, tint: '#16A34A' },
              { ch: 'b' as const, label: 'Blue', val: b, tint: '#2563EB' },
            ] as const
          ).map((row) => (
            <View key={row.ch} style={styles.rgbRow}>
              <Text style={[styles.rgbLabel, { color: row.tint }]}>
                {row.label}: {row.val}
              </Text>
              <View style={styles.rgbBtns}>
                {[-32, -8, +8, +32].map((delta) => (
                  <TouchableOpacity
                    key={delta}
                    style={styles.stepBtn}
                    onPress={() => adjustChannel(row.ch, delta)}
                  >
                    <Text style={styles.stepText}>{delta > 0 ? `+${delta}` : delta}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          ))}
        </View>
      ) : null}
    </View>
  );
}

export function QuickCategoryModal({
  visible,
  scope,
  parentId = null,
  parentName,
  onClose,
  onCreated,
}: {
  visible: boolean;
  scope: CategoryScope;
  parentId?: number | null;
  parentName?: string;
  onClose: () => void;
  onCreated: (created: ExpenseCategory) => void;
}) {
  const queryClient = useQueryClient();
  const [name, setName] = useState('');
  const [nameGu, setNameGu] = useState('');
  const [icon, setIcon] = useState('receipt');
  const [color, setColor] = useState('#0D9488');
  const [fieldLabel, setFieldLabel] = useState('');
  const [fieldSchema, setFieldSchema] = useState<CategoryFieldDefinition[]>([]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const mutation = useMutation({
    mutationFn: () =>
      masterDataApi.createCategory({
        parentId: parentId ?? null,
        name: name.trim(),
        nameGu: nameGu.trim() || null,
        scope,
        icon,
        color: /^#[0-9A-Fa-f]{6}$/.test(color) ? color : '#0D9488',
        sortOrder: 50,
        fieldSchema,
      }),
    onSuccess: (created) => {
      queryClient.invalidateQueries({ queryKey: ['categories'] });
      setName('');
      setNameGu('');
      setFieldSchema([]);
      setErrorMsg(null);
      onCreated(created);
      onClose();
    },
    onError: (err) => setErrorMsg(extractApiErrorMessage(err)),
  });

  const addCustomFieldDef = () => {
    if (!fieldLabel.trim()) return;
    const key = fieldLabel
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_');
    setFieldSchema((prev) => [
      ...prev,
      { key: key || `field_${prev.length + 1}`, label: fieldLabel.trim(), type: 'text' },
    ]);
    setFieldLabel('');
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.modalCard}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>
              {parentId ? `New Subcategory (${parentName})` : 'Add New Category'}
            </Text>
            <TouchableOpacity onPress={onClose}>
              <MaterialCommunityIcons name="close" size={24} color={COLORS.textPrimary} />
            </TouchableOpacity>
          </View>

          <ScrollView contentContainerStyle={{ paddingBottom: 20 }} keyboardShouldPersistTaps="handled">
            <Text style={styles.label}>Category Name *</Text>
            <TextInput
              style={styles.input}
              value={name}
              onChangeText={setName}
              placeholder="e.g. Tuition Fees / Repair"
            />

            <Text style={styles.label}>Gujarati Name (Optional)</Text>
            <TextInput
              style={styles.input}
              value={nameGu}
              onChangeText={setNameGu}
              placeholder="વૈકલ્પિક નામ"
            />

            <Text style={styles.label}>Choose Icon</Text>
            <View style={styles.iconGrid}>
              {CATEGORY_ICON_CHOICES.map((ic) => {
                const selected = icon === ic;
                return (
                  <TouchableOpacity
                    key={ic}
                    style={[
                      styles.iconTile,
                      selected && { backgroundColor: color, borderColor: color },
                    ]}
                    onPress={() => setIcon(ic)}
                  >
                    <MaterialCommunityIcons
                      name={ic as keyof typeof MaterialCommunityIcons.glyphMap}
                      size={22}
                      color={selected ? '#FFFFFF' : COLORS.secondary}
                    />
                  </TouchableOpacity>
                );
              })}
            </View>

            <Text style={styles.label}>Choose Color</Text>
            <ColorPickerControl color={color} onChange={setColor} />

            <Text style={styles.label}>Optional Detail Fields for This Category</Text>
            <View style={styles.addFieldRow}>
              <TextInput
                style={[styles.input, { flex: 1 }]}
                value={fieldLabel}
                onChangeText={setFieldLabel}
                placeholder="e.g. Policy No. / Meter Reading"
              />
              <TouchableOpacity style={styles.addFieldBtn} onPress={addCustomFieldDef}>
                <Text style={styles.addFieldBtnText}>+ Add</Text>
              </TouchableOpacity>
            </View>
            {fieldSchema.map((f, idx) => (
              <View key={f.key + idx} style={styles.fieldChip}>
                <Text style={styles.fieldChipText}>{f.label}</Text>
                <TouchableOpacity
                  onPress={() => setFieldSchema((prev) => prev.filter((_, i) => i !== idx))}
                >
                  <MaterialCommunityIcons name="close-circle" size={18} color={COLORS.error} />
                </TouchableOpacity>
              </View>
            ))}

            {errorMsg ? <Text style={styles.err}>{errorMsg}</Text> : null}

            <View style={{ marginTop: SPACING.md }}>
              <AccessibleButton
                title="Create & Select Category"
                icon="check"
                loading={mutation.isPending}
                onPress={() => {
                  if (!name.trim()) {
                    setErrorMsg('Category name is required');
                    return;
                  }
                  mutation.mutate();
                }}
              />
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
    justifyContent: 'flex-end',
  },
  modalCard: {
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: SPACING.md,
    maxHeight: '88%',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  modalTitle: { ...TYPOGRAPHY.h2 },
  label: { ...TYPOGRAPHY.bodyLarge, fontWeight: '700', marginTop: 12, marginBottom: 6 },
  input: {
    backgroundColor: COLORS.background,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    minHeight: 46,
    fontSize: 15,
  },
  iconGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  iconTile: {
    width: 44,
    height: 44,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.surface,
  },
  swatchGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, alignItems: 'center' },
  colorDot: { width: 34, height: 34, borderRadius: 17 },
  colorDotSelected: { borderWidth: 3, borderColor: COLORS.secondary },
  customColorBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: COLORS.primary,
  },
  customColorBtnText: { fontSize: 12, fontWeight: '700', color: COLORS.primary },
  pickerBox: {
    marginTop: 10,
    backgroundColor: COLORS.background,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 8,
  },
  previewRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  previewCircle: { width: 36, height: 36, borderRadius: 18, borderWidth: 1, borderColor: COLORS.border },
  hexInput: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 8,
    paddingHorizontal: 10,
    minHeight: 40,
    fontWeight: '700',
  },
  rgbRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  rgbLabel: { fontSize: 13, fontWeight: '700' },
  rgbBtns: { flexDirection: 'row', gap: 6 },
  stepBtn: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  stepText: { fontSize: 12, fontWeight: '700' },
  addFieldRow: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  addFieldBtn: {
    backgroundColor: COLORS.secondary,
    paddingHorizontal: 14,
    minHeight: 46,
    borderRadius: 10,
    justifyContent: 'center',
  },
  addFieldBtnText: { color: '#FFFFFF', fontWeight: '700' },
  fieldChip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.primaryLight,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    marginTop: 6,
  },
  fieldChipText: { fontWeight: '700', color: COLORS.secondary },
  err: { color: COLORS.error, fontWeight: '700', marginTop: 10 },
});
