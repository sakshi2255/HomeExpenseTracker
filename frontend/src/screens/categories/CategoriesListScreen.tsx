import React from 'react';
import { FlatList, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { masterDataApi } from '../../services/api.service';
import { extractApiErrorMessage } from '../../services/apiClient';
import { COLORS, SPACING, TYPOGRAPHY } from '../../theme/theme';
import { HeaderBar } from '../../components/navigation/HeaderBar';
import {
  AccessibleButton,
  EmptyState,
  ErrorState,
  LoadingState,
} from '../../components/common/StateComponents';
import { RootStackParamList } from '../../navigation/types';
import { useLanguage } from '../../context/LanguageContext';

type Props = NativeStackScreenProps<RootStackParamList, 'CategoriesList'>;

export function CategoriesListScreen({ navigation }: Props) {
  const { t } = useLanguage();
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: ['categories', 'admin'],
    queryFn: () => masterDataApi.listCategories({ includeInactive: true, includeArchived: true }),
  });

  const toggleMutation = useMutation({
    mutationFn: ({ id, isActive }: { id: number; isActive: boolean }) =>
      masterDataApi.updateCategoryStatus(id, { isActive }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['categories'] }),
  });

  return (
    <View style={styles.screen}>
      <HeaderBar title={t('categories')} onBack={() => navigation.goBack()} />
      <View style={{ padding: SPACING.md, paddingBottom: 0 }}>
        <AccessibleButton
          title="Add Category"
          icon="shape-plus"
          onPress={() => navigation.navigate('AddEditCategory', {})}
        />
      </View>

      {query.isLoading ? (
        <LoadingState />
      ) : query.error ? (
        <ErrorState message={extractApiErrorMessage(query.error)} onRetry={query.refetch} />
      ) : (
        <FlatList
          data={query.data ?? []}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={{ padding: SPACING.md }}
          ListEmptyComponent={<EmptyState title="No categories configured" />}
          renderItem={({ item }) => (
            <TouchableOpacity
              style={styles.card}
              onPress={() => navigation.navigate('AddEditCategory', { category: item })}
            >
              <View style={[styles.iconCircle, { backgroundColor: `${item.color}20` }]}>
                <MaterialCommunityIcons
                  name={(item.icon as keyof typeof MaterialCommunityIcons.glyphMap) || 'receipt'}
                  size={22}
                  color={item.color}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.title}>
                  {item.parent?.name ? `${item.parent.name} → ` : ''}
                  {item.name}
                  {item.nameGu ? ` (${item.nameGu})` : ''}
                </Text>
                <Text style={styles.sub}>
                  Scope: {item.scope} • Fields: {item.fieldSchema?.length ?? 0}
                  {item.isArchived ? ' • ARCHIVED' : ''}
                </Text>
              </View>
              <TouchableOpacity
                style={[
                  styles.statusBtn,
                  { backgroundColor: item.isActive ? COLORS.successLight : COLORS.errorLight },
                ]}
                onPress={() => toggleMutation.mutate({ id: item.id, isActive: !item.isActive })}
              >
                <Text
                  style={{
                    fontSize: 12,
                    fontWeight: '700',
                    color: item.isActive ? COLORS.success : COLORS.error,
                  }}
                >
                  {item.isActive ? 'ACTIVE' : 'INACTIVE'}
                </Text>
              </TouchableOpacity>
            </TouchableOpacity>
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.background },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  iconCircle: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center' },
  title: { ...TYPOGRAPHY.bodyLarge, fontWeight: '700' },
  sub: { fontSize: 12, color: COLORS.textSecondary, marginTop: 2 },
  statusBtn: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 10 },
});
