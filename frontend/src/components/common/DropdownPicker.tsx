import React, { useState } from 'react';
import {
  FlatList,
  Modal,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { COLORS, SPACING, TYPOGRAPHY } from '../../theme/theme';

export interface DropdownOption {
  value: string;
  label: string;
  subtitle?: string;
  icon?: string;
  color?: string;
}

export function DropdownPicker({
  label,
  placeholder = 'Select an option...',
  options,
  selectedValue,
  onSelect,
  addNewLabel,
  onAddNew,
  allowClear = false,
  searchable = true,
  testID,
}: {
  label: string;
  placeholder?: string;
  options: DropdownOption[];
  selectedValue?: string | null;
  onSelect: (value: string | null) => void;
  addNewLabel?: string;
  onAddNew?: () => void;
  allowClear?: boolean;
  searchable?: boolean;
  testID?: string;
}) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');

  const selected = options.find((o) => o.value === selectedValue);
  const filtered = search.trim()
    ? options.filter((o) =>
        `${o.label} ${o.subtitle ?? ''}`.toLowerCase().includes(search.trim().toLowerCase()),
      )
    : options;

  return (
    <View style={styles.wrapper}>
      <Text style={styles.label}>{label}</Text>
      <TouchableOpacity
        style={styles.trigger}
        onPress={() => {
          setSearch('');
          setOpen(true);
        }}
        testID={testID}
        accessibilityRole="button"
      >
        {selected ? (
          <View style={styles.selectedWrap}>
            {selected.icon ? (
              <View
                style={[
                  styles.iconDot,
                  { backgroundColor: `${selected.color ?? COLORS.primary}20` },
                ]}
              >
                <MaterialCommunityIcons
                  name={selected.icon as keyof typeof MaterialCommunityIcons.glyphMap}
                  size={20}
                  color={selected.color ?? COLORS.primary}
                />
              </View>
            ) : null}
            <View style={{ flex: 1 }}>
              <Text style={styles.selectedText} numberOfLines={1}>
                {selected.label}
              </Text>
              {selected.subtitle ? (
                <Text style={styles.selectedSub} numberOfLines={1}>
                  {selected.subtitle}
                </Text>
              ) : null}
            </View>
          </View>
        ) : (
          <Text style={styles.placeholder}>{placeholder}</Text>
        )}
        <MaterialCommunityIcons name="chevron-down" size={24} color={COLORS.textSecondary} />
      </TouchableOpacity>

      <Modal visible={open} transparent animationType="slide" onRequestClose={() => setOpen(false)}>
        <View style={styles.backdrop}>
          <View style={styles.sheet}>
            <View style={styles.sheetHeader}>
              <Text style={styles.sheetTitle}>{label}</Text>
              <TouchableOpacity onPress={() => setOpen(false)} style={{ padding: 6 }}>
                <MaterialCommunityIcons name="close" size={24} color={COLORS.textPrimary} />
              </TouchableOpacity>
            </View>

            {searchable ? (
              <View style={styles.searchBox}>
                <MaterialCommunityIcons name="magnify" size={20} color={COLORS.textMuted} />
                <TextInput
                  style={styles.searchInput}
                  value={search}
                  onChangeText={setSearch}
                  placeholder="Search..."
                  placeholderTextColor={COLORS.textMuted}
                />
              </View>
            ) : null}

            {allowClear && selectedValue ? (
              <TouchableOpacity
                style={styles.clearRow}
                onPress={() => {
                  onSelect(null);
                  setOpen(false);
                }}
              >
                <Text style={styles.clearText}>Clear selection</Text>
              </TouchableOpacity>
            ) : null}

            <FlatList
              data={filtered}
              keyExtractor={(item) => item.value}
              style={{ maxHeight: 340 }}
              ListEmptyComponent={
                <Text style={styles.emptyText}>No matching options found</Text>
              }
              renderItem={({ item }) => {
                const isSelected = item.value === selectedValue;
                return (
                  <TouchableOpacity
                    style={[styles.optionRow, isSelected && styles.optionRowSelected]}
                    onPress={() => {
                      onSelect(item.value);
                      setOpen(false);
                    }}
                  >
                    {item.icon ? (
                      <View
                        style={[
                          styles.iconDot,
                          { backgroundColor: `${item.color ?? COLORS.primary}20` },
                        ]}
                      >
                        <MaterialCommunityIcons
                          name={item.icon as keyof typeof MaterialCommunityIcons.glyphMap}
                          size={20}
                          color={item.color ?? COLORS.primary}
                        />
                      </View>
                    ) : null}
                    <View style={{ flex: 1 }}>
                      <Text style={styles.optionLabel}>{item.label}</Text>
                      {item.subtitle ? (
                        <Text style={styles.optionSub}>{item.subtitle}</Text>
                      ) : null}
                    </View>
                    {isSelected ? (
                      <MaterialCommunityIcons name="check-circle" size={22} color={COLORS.primary} />
                    ) : null}
                  </TouchableOpacity>
                );
              }}
            />

            {addNewLabel && onAddNew ? (
              <TouchableOpacity
                style={styles.addNewBtn}
                onPress={() => {
                  setOpen(false);
                  onAddNew();
                }}
              >
                <MaterialCommunityIcons name="plus-circle" size={22} color="#FFFFFF" />
                <Text style={styles.addNewText}>{addNewLabel}</Text>
              </TouchableOpacity>
            ) : null}
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { marginTop: SPACING.md },
  label: { ...TYPOGRAPHY.bodyLarge, fontWeight: '700', marginBottom: 6 },
  trigger: {
    backgroundColor: COLORS.surface,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    minHeight: 54,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  selectedWrap: { flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 },
  iconDot: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  selectedText: { fontSize: 16, fontWeight: '700', color: COLORS.textPrimary },
  selectedSub: { fontSize: 12, color: COLORS.textSecondary },
  placeholder: { fontSize: 15, color: COLORS.textMuted, flex: 1 },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.5)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: SPACING.md,
    maxHeight: '80%',
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  sheetTitle: { ...TYPOGRAPHY.h2 },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surfaceVariant,
    borderRadius: 10,
    paddingHorizontal: 12,
    minHeight: 44,
    gap: 8,
    marginBottom: 10,
  },
  searchInput: { flex: 1, fontSize: 15, color: COLORS.textPrimary },
  clearRow: {
    paddingVertical: 8,
    alignItems: 'flex-end',
    marginBottom: 4,
  },
  clearText: { color: COLORS.error, fontWeight: '700', fontSize: 13 },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    paddingHorizontal: 10,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.surfaceVariant,
    borderRadius: 10,
  },
  optionRowSelected: { backgroundColor: COLORS.primaryLight },
  optionLabel: { fontSize: 16, fontWeight: '700', color: COLORS.textPrimary },
  optionSub: { fontSize: 12, color: COLORS.textSecondary },
  emptyText: { textAlign: 'center', color: COLORS.textMuted, padding: 20 },
  addNewBtn: {
    marginTop: 12,
    backgroundColor: COLORS.primary,
    minHeight: 52,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  addNewText: { color: '#FFFFFF', fontSize: 16, fontWeight: '800' },
});
