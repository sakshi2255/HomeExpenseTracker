import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
import { AuthenticatedUser } from '../types/models';

const ACCESS_TOKEN_KEY = 'fem_access_token';
const REFRESH_TOKEN_KEY = 'fem_refresh_token';
const USER_SESSION_KEY = 'fem_user_session';
const UNLOCKED_FAMILY_KEY = 'fem_unlocked_family';
const LANGUAGE_KEY = 'fem_language';

export interface UnlockedFamily {
  id: number;
  name: string;
  currency?: string;
}

const memoryStore = new Map<string, string>();

function getWebStorage(): Storage | null {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
  } catch {
    // ignore
  }
  return null;
}

async function setItem(key: string, value: string): Promise<void> {
  if (Platform.OS === 'web') {
    const ls = getWebStorage();
    if (ls) ls.setItem(key, value);
    else memoryStore.set(key, value);
    return;
  }
  try {
    await SecureStore.setItemAsync(key, value);
  } catch {
    memoryStore.set(key, value);
  }
}

async function getItem(key: string): Promise<string | null> {
  if (Platform.OS === 'web') {
    const ls = getWebStorage();
    return ls ? ls.getItem(key) : (memoryStore.get(key) ?? null);
  }
  try {
    return await SecureStore.getItemAsync(key);
  } catch {
    return memoryStore.get(key) ?? null;
  }
}

async function deleteItem(key: string): Promise<void> {
  memoryStore.delete(key);
  if (Platform.OS === 'web') {
    const ls = getWebStorage();
    if (ls) ls.removeItem(key);
    return;
  }
  try {
    await SecureStore.deleteItemAsync(key);
  } catch {
    // ignore
  }
}

export const tokenStorage = {
  async saveTokens(accessToken: string, refreshToken: string) {
    await Promise.all([
      setItem(ACCESS_TOKEN_KEY, accessToken),
      setItem(REFRESH_TOKEN_KEY, refreshToken),
    ]);
  },
  async saveAccessToken(accessToken: string) {
    await setItem(ACCESS_TOKEN_KEY, accessToken);
  },
  async getAccessToken() {
    return getItem(ACCESS_TOKEN_KEY);
  },
  async getRefreshToken() {
    return getItem(REFRESH_TOKEN_KEY);
  },
  async saveUserSession(user: AuthenticatedUser) {
    await setItem(USER_SESSION_KEY, JSON.stringify(user));
  },
  async getUserSession(): Promise<AuthenticatedUser | null> {
    const raw = await getItem(USER_SESSION_KEY);
    if (!raw) return null;
    try {
      return JSON.parse(raw) as AuthenticatedUser;
    } catch {
      return null;
    }
  },
  async saveUnlockedFamily(family: UnlockedFamily) {
    await setItem(UNLOCKED_FAMILY_KEY, JSON.stringify(family));
  },
  async getUnlockedFamily(): Promise<UnlockedFamily | null> {
    const raw = await getItem(UNLOCKED_FAMILY_KEY);
    if (!raw) return null;
    try {
      return JSON.parse(raw) as UnlockedFamily;
    } catch {
      return null;
    }
  },
  async clearUnlockedFamily() {
    await deleteItem(UNLOCKED_FAMILY_KEY);
  },
  async clearTokens() {
    await Promise.all([
      deleteItem(ACCESS_TOKEN_KEY),
      deleteItem(REFRESH_TOKEN_KEY),
      deleteItem(USER_SESSION_KEY),
      deleteItem(UNLOCKED_FAMILY_KEY),
    ]);
  },
  async setLanguage(lang: 'en' | 'gu') {
    await setItem(LANGUAGE_KEY, lang);
  },
  async getLanguage(): Promise<'en' | 'gu' | null> {
    const v = await getItem(LANGUAGE_KEY);
    return v === 'gu' || v === 'en' ? v : null;
  },
};
