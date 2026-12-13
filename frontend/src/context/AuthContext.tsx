import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import axios from 'axios';
import { useQueryClient } from '@tanstack/react-query';
import { authApi } from '../services/api.service';
import { registerSessionExpiredHandler } from '../services/apiClient';
import { tokenStorage, UnlockedFamily } from '../services/storage.service';
import { AuthenticatedUser, EntryMode, MemberProfileCard } from '../types/models';
import { useLanguage } from './LanguageContext';

interface AccountOwnerSummary {
  id: number;
  fullName: string;
  displayName: string;
  avatarColor: string;
}

interface AuthContextValue {
  user: AuthenticatedUser | null;
  accountOwner: AccountOwnerSummary | null;
  unlockedFamily: UnlockedFamily | null;
  entryMode: EntryMode;
  isInitializing: boolean;
  isAdmin: boolean;
  unlockFamily: (familyName: string, familyPin: string) => Promise<MemberProfileCard[]>;
  lockFamily: () => Promise<void>;
  loginWithPin: (userId: number, pin: string) => Promise<{ pinResetRequired?: boolean }>;
  loginWithFamilyPin: (userId: number, familyPin: string) => Promise<void>;
  loginWithPassword: (payload: { userId?: number; email?: string; password: string }) => Promise<void>;
  registerFamily: (payload: Parameters<typeof authApi.registerFamily>[0]) => Promise<void>;
  registerMember: (payload: Parameters<typeof authApi.registerMember>[0]) => Promise<void>;
  startAssistedMode: (accountOwnerId: number, reason: string) => Promise<void>;
  endAssistedMode: () => Promise<void>;
  logout: () => Promise<void>;
  refreshSessionUser: () => Promise<void>;
  hasPermission: (permissionCode: string) => boolean;
}

const AuthContext = createContext<AuthContextValue>({} as AuthContextValue);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthenticatedUser | null>(null);
  const [accountOwner, setAccountOwner] = useState<AccountOwnerSummary | null>(null);
  const [unlockedFamily, setUnlockedFamily] = useState<UnlockedFamily | null>(null);
  const [entryMode, setEntryMode] = useState<EntryMode>('SELF');
  const [isInitializing, setIsInitializing] = useState(true);
  const queryClient = useQueryClient();
  const { setLanguage } = useLanguage();
  const didBootstrapRef = useRef(false);

  const clearSession = useCallback(async () => {
    await tokenStorage.clearTokens();
    setUser(null);
    setAccountOwner(null);
    setUnlockedFamily(null);
    setEntryMode('SELF');
    queryClient.clear();
  }, [queryClient]);

  const applyAuthenticatedUser = useCallback(
    async (
      authUser: AuthenticatedUser,
      owner?: AccountOwnerSummary,
      mode: EntryMode = 'SELF',
      syncLanguageFromProfile = true,
    ) => {
      await tokenStorage.saveUserSession(authUser);
      if (authUser.role === 'FAMILY_MEMBER') {
        const fam = {
          id: authUser.householdId,
          name: authUser.householdName,
          currency: authUser.currency,
        };
        await tokenStorage.saveUnlockedFamily(fam);
        setUnlockedFamily(fam);
      }
      setUser(authUser);
      setAccountOwner(
        owner ?? {
          id: authUser.id,
          fullName: authUser.fullName,
          displayName: authUser.displayName,
          avatarColor: authUser.avatarColor,
        },
      );
      setEntryMode(mode);
      if (syncLanguageFromProfile) {
        const savedLang = await tokenStorage.getLanguage();
        if (!savedLang && (authUser.preferredLanguage === 'gu' || authUser.preferredLanguage === 'en')) {
          await setLanguage(authUser.preferredLanguage);
        }
      }
    },
    [setLanguage],
  );

  const refreshSessionUser = useCallback(async () => {
    const me = await authApi.getMe();
    await applyAuthenticatedUser(me.operator, me.accountOwner, me.entryMode, false);
  }, [applyAuthenticatedUser]);

  useEffect(() => {
    registerSessionExpiredHandler(() => {
      clearSession();
    });

    if (didBootstrapRef.current) return;
    didBootstrapRef.current = true;

    (async () => {
      let initializedEarly = false;
      try {
        const [accessToken, refreshToken, cachedUser, savedFamily] = await Promise.all([
          tokenStorage.getAccessToken(),
          tokenStorage.getRefreshToken(),
          tokenStorage.getUserSession(),
          tokenStorage.getUnlockedFamily(),
        ]);

        if (savedFamily) {
          setUnlockedFamily(savedFamily);
        }

        if (accessToken || refreshToken) {
          if (cachedUser) {
            setUser(cachedUser);
            setAccountOwner({
              id: cachedUser.id,
              fullName: cachedUser.fullName,
              displayName: cachedUser.displayName,
              avatarColor: cachedUser.avatarColor,
            });
            setEntryMode(cachedUser.entryMode ?? 'SELF');
            setIsInitializing(false);
            initializedEarly = true;
          }
          try {
            await refreshSessionUser();
          } catch (err) {
            if (
              axios.isAxiosError(err) &&
              err.response &&
              (err.response.status === 401 || err.response.status === 403)
            ) {
              await clearSession();
            }
          }
        }
      } finally {
        if (!initializedEarly) {
          setIsInitializing(false);
        }
      }
    })();
  }, [clearSession, refreshSessionUser]);

  const unlockFamily = async (familyName: string, familyPin: string) => {
    const res = await authApi.verifyFamily({ familyName, familyPin });
    await tokenStorage.saveUnlockedFamily(res.household);
    setUnlockedFamily(res.household);
    return res.members;
  };

  const lockFamily = async () => {
    await tokenStorage.clearUnlockedFamily();
    setUnlockedFamily(null);
  };

  const loginWithPin = async (userId: number, pin: string) => {
    const res = await authApi.loginWithPin({ userId, pin });
    await tokenStorage.saveTokens(res.accessToken, res.refreshToken);
    await applyAuthenticatedUser(res.user);
    return { pinResetRequired: res.pinResetRequired };
  };

  const loginWithFamilyPin = async (userId: number, familyPin: string) => {
    const res = await authApi.loginWithFamilyPin({ userId, familyPin });
    await tokenStorage.saveTokens(res.accessToken, res.refreshToken);
    await applyAuthenticatedUser(res.user);
  };

  const loginWithPassword = async (payload: { userId?: number; email?: string; password: string }) => {
    const res = await authApi.loginWithPassword(payload);
    await tokenStorage.saveTokens(res.accessToken, res.refreshToken);
    await applyAuthenticatedUser(res.user);
  };

  const registerFamily = async (payload: Parameters<typeof authApi.registerFamily>[0]) => {
    const res = await authApi.registerFamily(payload);
    await tokenStorage.saveTokens(res.accessToken, res.refreshToken);
    await applyAuthenticatedUser(res.user);
  };

  const registerMember = async (payload: Parameters<typeof authApi.registerMember>[0]) => {
    const res = await authApi.registerMember(payload);
    await tokenStorage.saveTokens(res.accessToken, res.refreshToken);
    await applyAuthenticatedUser(res.user);
  };

  const startAssistedMode = async (accountOwnerId: number, reason: string) => {
    const res = await authApi.startAssistedAccess({ accountOwnerId, reason });
    await tokenStorage.saveAccessToken(res.accessToken);
    setEntryMode('ASSISTED');
    setAccountOwner(res.accountOwner);
    queryClient.invalidateQueries();
  };

  const endAssistedMode = async () => {
    const res = await authApi.endAssistedAccess();
    await tokenStorage.saveAccessToken(res.accessToken);
    setEntryMode('SELF');
    if (user) {
      setAccountOwner({
        id: user.id,
        fullName: user.fullName,
        displayName: user.displayName,
        avatarColor: user.avatarColor,
      });
    }
    queryClient.invalidateQueries();
  };

  const logout = async () => {
    try {
      await authApi.logout();
    } catch {
      // Proceed with local token revocation even if offline
    }
    await clearSession();
  };

  // Admin rights belong strictly to the project SUPER_ADMIN user ID.
  const isAdmin = user?.role === 'SUPER_ADMIN';

  const hasPermission = (permissionCode: string) => {
    if (!user) return false;
    if (user.role === 'SUPER_ADMIN') return true;
    return user.permissions.includes(permissionCode);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        accountOwner,
        unlockedFamily,
        entryMode,
        isInitializing,
        isAdmin,
        unlockFamily,
        lockFamily,
        loginWithPin,
        loginWithFamilyPin,
        loginWithPassword,
        registerFamily,
        registerMember,
        startAssistedMode,
        endAssistedMode,
        logout,
        refreshSessionUser,
        hasPermission,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
