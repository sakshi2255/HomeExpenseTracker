import React from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { adminApi } from '../../services/api.service';
import { extractApiErrorMessage } from '../../services/apiClient';
import { COLORS, SPACING, TYPOGRAPHY } from '../../theme/theme';
import { formatDateTime } from '../../utils/formatters';
import { HeaderBar } from '../../components/navigation/HeaderBar';
import { ErrorState, LoadingState } from '../../components/common/StateComponents';
import { SummaryMetricCard } from '../../components/cards/SummaryCards';
import { RootStackParamList } from '../../navigation/types';

type Nav = NativeStackNavigationProp<RootStackParamList>;

export function AdminDashboardScreen() {
  const navigation = useNavigation<Nav>();

  const adminQuery = useQuery({
    queryKey: ['admin-system-dashboard'],
    queryFn: adminApi.getDashboard,
  });

  const counts = adminQuery.data?.counts;
  const families: Array<{
    id: number;
    name: string;
    currency: string;
    memberCount: number;
    isActive: boolean;
    createdAt: string;
  }> = adminQuery.data?.families ?? [];
  const users: Array<{
    id: number;
    fullName: string;
    displayName: string;
    email: string | null;
    householdName: string;
    status: string;
    lastLoginAt: string | null;
  }> = adminQuery.data?.users ?? [];
  const recentLogins: Array<{
    id: number;
    authMethod: string;
    createdAt: string;
    user: { displayName: string; fullName: string };
    household: { name: string };
  }> = adminQuery.data?.recentLogins ?? [];

  return (
    <View style={styles.screen}>
      <HeaderBar
        title="Developer Admin Monitor"
        subtitle="Total Users & Platform Activity Tracking"
        onBack={navigation.canGoBack() ? () => navigation.goBack() : undefined}
      />

      {adminQuery.isLoading ? (
        <LoadingState />
      ) : adminQuery.error ? (
        <ErrorState
          message={extractApiErrorMessage(adminQuery.error)}
          onRetry={adminQuery.refetch}
        />
      ) : (
        <ScrollView
          contentContainerStyle={styles.content}
          refreshControl={
            <RefreshControl refreshing={adminQuery.isRefetching} onRefresh={adminQuery.refetch} />
          }
        >
          <View style={styles.grid}>
            <SummaryMetricCard
              title="Total Users"
              value={String(counts?.totalUsers ?? 0)}
              subtitle={`${counts?.activeUsers ?? 0} Active • ${counts?.inactiveUsers ?? 0} Inactive`}
              icon="account-group"
              accentColor={COLORS.primary}
            />
            <SummaryMetricCard
              title="Registered Families"
              value={String(counts?.totalFamilies ?? 0)}
              subtitle="Active households"
              icon="home-account"
              accentColor={COLORS.secondary}
            />
            <SummaryMetricCard
              title="Total Activities"
              value={String(counts?.totalActivities ?? 0)}
              subtitle="Tap to view all logs"
              icon="history"
              accentColor={COLORS.success}
              onPress={() => navigation.navigate('ActivityDashboard')}
            />
            <SummaryMetricCard
              title="Recent Logins"
              value={String(counts?.recentLoginCount ?? 0)}
              subtitle="Across all families"
              icon="login-variant"
              accentColor="#0284C7"
            />
          </View>

          <Text style={styles.sectionTitle}>Registered Families</Text>
          {families.map((fam) => (
            <View key={fam.id} style={styles.cardRow}>
              <MaterialCommunityIcons name="home-group" size={24} color={COLORS.primary} />
              <View style={{ flex: 1 }}>
                <Text style={styles.rowTitle}>{fam.name}</Text>
                <Text style={styles.rowSub}>
                  Members: {fam.memberCount} • Currency: {fam.currency}
                </Text>
              </View>
              <Text style={styles.badgeActive}>{fam.isActive ? 'ACTIVE' : 'INACTIVE'}</Text>
            </View>
          ))}

          <Text style={[styles.sectionTitle, { marginTop: SPACING.md }]}>
            All App Users ({users.length})
          </Text>
          {users.map((u) => (
            <View key={u.id} style={styles.cardRow}>
              <MaterialCommunityIcons name="account-circle" size={26} color={COLORS.secondary} />
              <View style={{ flex: 1 }}>
                <Text style={styles.rowTitle}>
                  {u.fullName} ({u.displayName})
                </Text>
                <Text style={styles.rowSub}>
                  Family: {u.householdName}
                  {u.email ? ` • ${u.email}` : ''}
                </Text>
                <Text style={styles.rowTime}>
                  Last Login: {u.lastLoginAt ? formatDateTime(u.lastLoginAt) : 'Never'}
                </Text>
              </View>
              <Text
                style={[
                  styles.statusText,
                  { color: u.status === 'ACTIVE' ? COLORS.success : COLORS.error },
                ]}
              >
                {u.status}
              </Text>
            </View>
          ))}

          <Text style={[styles.sectionTitle, { marginTop: SPACING.md }]}>
            Recent User Logins
          </Text>
          {recentLogins.map((login) => (
            <View key={login.id} style={styles.cardRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.rowTitle}>
                  {login.user.fullName} ({login.household.name})
                </Text>
                <Text style={styles.rowSub}>
                  Method: {login.authMethod} • {formatDateTime(login.createdAt)}
                </Text>
              </View>
            </View>
          ))}

          <TouchableOpacity
            style={styles.logLinkBtn}
            onPress={() => navigation.navigate('ActivityDashboard')}
          >
            <MaterialCommunityIcons name="format-list-bulleted" size={22} color="#FFFFFF" />
            <Text style={styles.logLinkText}>Open Full User Activity Logs</Text>
          </TouchableOpacity>
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.background },
  content: { padding: SPACING.md, paddingBottom: 32 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: SPACING.md },
  sectionTitle: { ...TYPOGRAPHY.h3, marginBottom: 8 },
  cardRow: {
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 12,
    marginBottom: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  rowTitle: { fontSize: 15, fontWeight: '700', color: COLORS.textPrimary },
  rowSub: { fontSize: 12, color: COLORS.textSecondary, marginTop: 2 },
  rowTime: { fontSize: 11, color: COLORS.textMuted, marginTop: 2 },
  badgeActive: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.success,
    backgroundColor: COLORS.successLight,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  statusText: { fontSize: 11, fontWeight: '800' },
  logLinkBtn: {
    marginTop: SPACING.md,
    backgroundColor: COLORS.secondary,
    borderRadius: 12,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  logLinkText: { color: '#FFFFFF', fontWeight: '800', fontSize: 15 },
});
