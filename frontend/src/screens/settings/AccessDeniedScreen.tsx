import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { COLORS, SPACING, TYPOGRAPHY } from '../../theme/theme';
import { AccessibleButton } from '../../components/common/StateComponents';
import { useLanguage } from '../../context/LanguageContext';

export function AccessDeniedScreen() {
  const navigation = useNavigation();
  const { t } = useLanguage();

  return (
    <View style={styles.container}>
      <MaterialCommunityIcons name="shield-lock-outline" size={72} color={COLORS.error} />
      <Text style={styles.title}>{t('accessDenied')}</Text>
      <Text style={styles.msg}>{t('accessDeniedMessage')}</Text>
      <View style={{ marginTop: SPACING.lg, width: '100%' }}>
        <AccessibleButton title="Go Back" icon="arrow-left" onPress={() => navigation.goBack()} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
    alignItems: 'center',
    justifyContent: 'center',
    padding: SPACING.lg,
  },
  title: { ...TYPOGRAPHY.h1, color: COLORS.error, marginTop: SPACING.md },
  msg: { ...TYPOGRAPHY.body, color: COLORS.textSecondary, textAlign: 'center', marginTop: 8 },
});
