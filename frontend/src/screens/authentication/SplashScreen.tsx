import React from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { COLORS } from '../../theme/theme';
import { useLanguage } from '../../context/LanguageContext';

export function SplashScreen() {
  const { t } = useLanguage();
  return (
    <View style={styles.container}>
      <View style={styles.logoBox}>
        <MaterialCommunityIcons name="home-heart" size={64} color="#FFFFFF" />
      </View>
      <Text style={styles.title}>{t('appName')}</Text>
      <Text style={styles.subtitle}>{t('appSubtitle')}</Text>
      <ActivityIndicator size="large" color="#FFFFFF" style={{ marginTop: 32 }} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  logoBox: {
    width: 112,
    height: 112,
    borderRadius: 28,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  title: { fontSize: 28, fontWeight: '800', color: '#FFFFFF', textAlign: 'center' },
  subtitle: { fontSize: 16, color: '#CCFBF1', marginTop: 8, textAlign: 'center' },
});
