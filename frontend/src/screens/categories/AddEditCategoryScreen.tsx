import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { masterDataApi } from '../../services/api.service';
import { extractApiErrorMessage } from '../../services/apiClient';
import { useCategories } from '../../hooks/useMasterData';
import { COLORS, SPACING, TYPOGRAPHY } from '../../theme/theme';
import { HeaderBar } from '../../components/navigation/HeaderBar';
import { AccessibleButton } from '../../components/common/StateComponents';
import { DropdownPicker } from '../../components/common/DropdownPicker';
import {
  CATEGORY_ICON_CHOICES,
  ColorPickerControl,
} from '../../components/modals/QuickCategoryModal';
import { CategoryFieldDefinition, CategoryScope } from '../../types/models';
import { RootStackParamList } from '../../navigation/types';

type Props = NativeStackScreenProps<RootStackParamList, 'AddEditCategory'>;

export function AddEditCategoryScreen({ route, navigation }: Props) {
  const existing = route.params?.category;
  const queryClient = useQueryClient();
  const categoriesQuery = useCategories();

  const [parentId, setParentId] = useState<number | null>(existing?.parentId ?? null);
  const [name, setName] = useState(existing?.name ?? '');
  const [nameGu, setNameGu] = useState(existing?.nameGu ?? '');
  const [scope, setScope] = useState<CategoryScope>(existing?.scope ?? 'BOTH');
  const [color, setColor] = useState(existing?.color ?? '#0D9488');
  const [icon, setIcon] = useState(existing?.icon ?? 'receipt');
  const [sortOrder, setSortOrder] = useState(String(existing?.sortOrder ?? 0));
  const [fieldSchema, setFieldSchema] = useState<CategoryFieldDefinition[]>(
    existing?.fieldSchema ?? [],
  );
  const [newFieldLabel, setNewFieldLabel] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const parentOptions = (categoriesQuery.data ?? [])
    .filter((c) => !c.parentId && c.id !== existing?.id)
    .map((c) => ({
      value: String(c.id),
      label: c.name,
      icon: c.icon,
      color: c.color,
    }));

  const mutation = useMutation({
    mutationFn: () => {
      const payload = {
        parentId,
        name: name.trim(),
        nameGu: nameGu.trim() || null,
        scope,
        color: /^#[0-9A-Fa-f]{6}$/.test(color) ? color : '#0D9488',
        icon,
        sortOrder: Number(sortOrder || 0),
        fieldSchema,
      };
      if (existing) return masterDataApi.updateCategory(existing.id, payload);
      return masterDataApi.createCategory(payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['categories'] });
      navigation.goBack();
    },
    onError: (err) => setErrorMsg(extractApiErrorMessage(err)),
  });

  const archiveMut = useMutation({
    mutationFn: () => masterDataApi.deleteCategory(existing!.id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['categories'] });
      navigation.goBack();
    },
    onError: (err) => setErrorMsg(extractApiErrorMessage(err)),
  });

  const handleAddFieldDef = () => {
    if (!newFieldLabel.trim()) return;
    const label = newFieldLabel.trim();
    const key = label.toLowerCase().replace(/[^a-z0-9]+/g, '_') || `field_${fieldSchema.length + 1}`;
    setFieldSchema((prev) => [...prev, { key, label, type: 'text' }]);
    setNewFieldLabel('');
  };

  return (
    <View style={styles.screen}>
      <HeaderBar
        title={existing ? 'Edit Category' : 'Add Category'}
        onBack={() => navigation.goBack()}
      />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <DropdownPicker
          label="Parent Category (Optional — for Subcategories)"
          placeholder="Top-level Category (None)"
          options={parentOptions}
          selectedValue={parentId ? String(parentId) : null}
          allowClear
          onSelect={(val) => setParentId(val ? Number(val) : null)}
        />

        <Text style={styles.label}>Category Name (English) *</Text>
        <TextInput style={styles.input} value={name} onChangeText={setName} />

        <Text style={styles.label}>Gujarati Label (Optional)</Text>
        <TextInput style={styles.input} value={nameGu} onChangeText={setNameGu} />

        <Text style={styles.label}>Scope</Text>
        <View style={styles.row}>
          {(['HOME', 'PERSONAL', 'BOTH'] as CategoryScope[]).map((s) => (
            <TouchableOpacity
              key={s}
              style={[styles.chip, scope === s && styles.chipActive]}
              onPress={() => setScope(s)}
            >
              <Text style={[styles.chipText, scope === s && { color: '#FFFFFF' }]}>{s}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <Text style={styles.label}>Color Options & Custom Picker</Text>
        <ColorPickerControl color={color} onChange={setColor} />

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

        <Text style={styles.label}>Optional Detail Fields Template</Text>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <TextInput
            style={[styles.input, { flex: 1 }]}
            value={newFieldLabel}
            onChangeText={setNewFieldLabel}
            placeholder="e.g. Validity Days / Phone Number"
          />
          <TouchableOpacity style={styles.addBtn} onPress={handleAddFieldDef}>
            <Text style={styles.addBtnText}>+ Add</Text>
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

        <Text style={styles.label}>Sort Order</Text>
        <TextInput
          style={styles.input}
          value={sortOrder}
          onChangeText={setSortOrder}
          keyboardType="number-pad"
        />

        {errorMsg ? <Text style={styles.errorText}>{errorMsg}</Text> : null}

        <View style={{ marginTop: SPACING.lg, gap: 12 }}>
          <AccessibleButton
            title={existing ? 'Update Category' : 'Create Category'}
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
          {existing ? (
            <AccessibleButton
              title="Archive / Delete Category"
              variant="danger"
              icon="archive"
              loading={archiveMut.isPending}
              onPress={() => archiveMut.mutate()}
            />
          ) : null}
        </View>
      </ScrollView>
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
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
  },
  chipActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  chipText: { fontWeight: '700', fontSize: 13 },
  iconGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  iconTile: {
    width: 46,
    height: 46,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addBtn: {
    backgroundColor: COLORS.secondary,
    borderRadius: 10,
    paddingHorizontal: 16,
    justifyContent: 'center',
    minHeight: 50,
  },
  addBtnText: { color: '#FFFFFF', fontWeight: '700' },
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
  errorText: { color: COLORS.error, fontWeight: '700', marginTop: 12 },
});
