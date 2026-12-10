import Constants from 'expo-constants';
import { Platform } from 'react-native';

function resolveDefaultApiUrl(): string {
  const extraUrl = Constants.expoConfig?.extra?.apiBaseUrl as string | undefined;
  if (process.env.EXPO_PUBLIC_API_URL) {
    return process.env.EXPO_PUBLIC_API_URL;
  }
  if (extraUrl && Platform.OS === 'android') {
    return extraUrl;
  }
  if (Platform.OS === 'web') {
    return 'http://localhost:4000/api';
  }
  return extraUrl ?? 'http://10.0.2.2:4000/api';
}

export const API_BASE_URL = resolveDefaultApiUrl();
