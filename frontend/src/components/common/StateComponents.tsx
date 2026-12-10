import React from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { COLORS, SPACING, TYPOGRAPHY } from '../../theme/theme';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';

export function AssistedBanner() {
  const { entryMode, accountOwner, user, endAssistedMode } = useAuth();
  const { t } = useLanguage();

  if (entryMode !== 'ASSISTED' || !accountOwner || !user) return null;

  return (
    <View style={styles.assistedBanner} accessibilityRole="alert">
      <View style={styles.assistedTextWrap}>
        <MaterialCommunityIcons name="account-switch" size={22} color={COLORS.warning} />
        <Text style={styles.assistedText}>
          {t('assistedModeActive')}: {accountOwner.displayName} (Operator: {user.displayName})
        </Text>
      </View>
      <TouchableOpacity onPress={endAssistedMode} style={styles.assistedExitBtn}>
        <Text style={styles.assistedExitText}>{t('endAssistedSession')}</Text>
      </TouchableOpacity>
    </View>
  );
}

export function LoadingState({ message }: { message?: string }) {
  const { t } = useLanguage();
  return (
    <View style={styles.centerBox}>
      <ActivityIndicator size="large" color={COLORS.primary} />
      <Text style={styles.stateText}>{message ?? t('loading')}</Text>
    </View>
  );
}

export function EmptyState({
  title,
  subtitle,
  icon = 'inbox-outline',
  actionLabel,
  onAction,
}: {
  title?: string;
  subtitle?: string;
  icon?: keyof typeof MaterialCommunityIcons.glyphMap;
  actionLabel?: string;
  onAction?: () => void;
}) {
  const { t } = useLanguage();
  return (
    <View style={styles.centerBox}>
      <MaterialCommunityIcons name={icon} size={54} color={COLORS.textMuted} />
      <Text style={styles.emptyTitle}>{title ?? t('noData')}</Text>
      {subtitle ? <Text style={styles.stateText}>{subtitle}</Text> : null}
      {actionLabel && onAction ? (
        <TouchableOpacity style={styles.primaryBtn} onPress={onAction}>
          <Text style={styles.primaryBtnText}>{actionLabel}</Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  const { t } = useLanguage();
  return (
    <View style={styles.centerBox}>
      <MaterialCommunityIcons name="alert-circle-outline" size={52} color={COLORS.error} />
      <Text style={styles.errorTitle}>Something went wrong</Text>
      <Text style={styles.stateText}>{message}</Text>
      {onRetry ? (
        <TouchableOpacity style={styles.primaryBtn} onPress={onRetry}>
          <Text style={styles.primaryBtnText}>{t('retry')}</Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );
}

export function AccessibleButton({
  title,
  onPress,
  variant = 'primary',
  icon,
  disabled = false,
  loading = false,
}: {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'danger' | 'outline';
  icon?: keyof typeof MaterialCommunityIcons.glyphMap;
  disabled?: boolean;
  loading?: boolean;
}) {
  const bgMap = {
    primary: COLORS.primary,
    secondary: COLORS.secondary,
    danger: COLORS.error,
    outline: COLORS.surface,
  };
  const textColor = variant === 'outline' ? COLORS.primary : '#FFFFFF';

  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={disabled || loading}
      accessibilityRole="button"
      style={[
        styles.accessibleBtn,
        {
          backgroundColor: bgMap[variant],
          borderWidth: variant === 'outline' ? 2 : 0,
          borderColor: COLORS.primary,
          opacity: disabled ? 0.5 : 1,
        },
      ]}
    >
      {loading ? (
        <ActivityIndicator color={textColor} />
      ) : (
        <>
          {icon ? <MaterialCommunityIcons name={icon} size={22} color={textColor} /> : null}
          <Text style={[styles.accessibleBtnText, { color: textColor }]}>{title}</Text>
        </>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  assistedBanner: {
    backgroundColor: COLORS.assistedBanner,
    borderBottomWidth: 2,
    borderBottomColor: COLORS.assistedBorder,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 8,
  },
  assistedTextWrap: { flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 },
  assistedText: { fontSize: 14, fontWeight: '700', color: COLORS.secondary, flexShrink: 1 },
  assistedExitBtn: {
    backgroundColor: COLORS.secondary,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
  },
  assistedExitText: { color: '#FFFFFF', fontWeight: '700', fontSize: 13 },
  centerBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: SPACING.lg,
    minHeight: 220,
  },
  emptyTitle: { ...TYPOGRAPHY.h3, marginTop: SPACING.md, textAlign: 'center' },
  errorTitle: { ...TYPOGRAPHY.h3, color: COLORS.error, marginTop: SPACING.md },
  stateText: {
    ...TYPOGRAPHY.body,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginTop: SPACING.sm,
  },
  primaryBtn: {
    marginTop: SPACING.md,
    backgroundColor: COLORS.primary,
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: 12,
    minHeight: 50,
    justifyContent: 'center',
  },
  primaryBtnText: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' },
  accessibleBtn: {
    minHeight: 54,
    borderRadius: 12,
    paddingHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  accessibleBtnText: { fontSize: 17, fontWeight: '700' },
});
