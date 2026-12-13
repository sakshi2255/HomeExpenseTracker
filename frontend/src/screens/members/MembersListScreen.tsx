import React from 'react';
import { FlatList, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { membersApi } from '../../services/api.service';
import { extractApiErrorMessage } from '../../services/apiClient';
import { COLORS, SPACING, TYPOGRAPHY } from '../../theme/theme';
import { getInitials } from '../../utils/formatters';
import { HeaderBar } from '../../components/navigation/HeaderBar';
import {
  AccessibleButton,
  EmptyState,
  ErrorState,
  LoadingState,
} from '../../components/common/StateComponents';
import { RootStackParamList } from '../../navigation/types';
import { useLanguage } from '../../context/LanguageContext';

type Props = NativeStackScreenProps<RootStackParamList, 'MembersList'>;

export function MembersListScreen({ navigation }: Props) {
  const { t } = useLanguage();
  const query = useQuery({
    queryKey: ['members'],
    queryFn: membersApi.list,
  });

  return (
    <View style={styles.screen}>
      <HeaderBar title={t('members')} onBack={() => navigation.goBack()} />
      <View style={{ padding: SPACING.md, paddingBottom: 0 }}>
        <AccessibleButton
          title="Add Family Member"
          icon="account-plus"
          onPress={() => navigation.navigate('AddEditMember', {})}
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
          ListEmptyComponent={<EmptyState title="No members found" />}
          renderItem={({ item }) => (
            <TouchableOpacity
              style={styles.card}
              onPress={() => navigation.navigate('AddEditMember', { member: item })}
            >
              <View style={[styles.avatar, { backgroundColor: item.avatarColor || COLORS.primary }]}>
                <Text style={styles.avatarText}>{getInitials(item.displayName)}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.name}>
                  {item.displayName} ({item.fullName})
                </Text>
                <Text style={styles.meta}>
                  {item.roleName}
                  {item.email ? ` • ${item.email}` : ''}
                </Text>
              </View>
              <View
                style={[
                  styles.badge,
                  {
                    backgroundColor:
                      item.status === 'ACTIVE' ? COLORS.successLight : COLORS.errorLight,
                  },
                ]}
              >
                <Text
                  style={{
                    fontSize: 11,
                    fontWeight: '800',
                    color: item.status === 'ACTIVE' ? COLORS.success : COLORS.error,
                  }}
                >
                  {item.status}
                </Text>
              </View>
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
    borderRadius: 14,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  avatar: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: '#FFFFFF', fontWeight: '800', fontSize: 17 },
  name: { ...TYPOGRAPHY.bodyLarge, fontWeight: '700' },
  meta: { fontSize: 12, color: COLORS.textSecondary, marginTop: 2 },
  badge: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 10 },
});
