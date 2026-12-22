/**
 * AgroMarket Authentication Context & Provider
 *
 * Provides:
 * - Reactive session state restored from SecureStore at startup
 * - Authoritative multi-role support with dynamic activeRole switching
 * - Centralized sign-in, registration, sign-out, and profile refresh
 * - Protected route triggers and session cleanup
 */

import React, { createContext, useState, useEffect, useCallback, useMemo } from 'react';
import { AuthUser, AuthSession, RegisterPayload } from '@/types/auth';
import { UserRole } from '@/constants/roles';
import { authService } from '../services/authService';

export interface AuthContextValue {
  user: AuthUser | null;
  session: AuthSession | null;
  activeRole: UserRole | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  setActiveRole: (role: UserRole) => void;
  signIn: (email: string, password: string) => Promise<void>;
  register: (payload: RegisterPayload) => Promise<void>;
  signOut: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [session, setSession] = useState<AuthSession | null>(null);
  const [activeRole, setActiveRoleState] = useState<UserRole | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // 1. Initial Session Restoration at App Startup
  useEffect(() => {
    let isMounted = true;

    authService
      .getStoredSession()
      .then((restoredSession) => {
        if (!isMounted) return;
        if (restoredSession && restoredSession.user) {
          setSession(restoredSession);
          const primaryRole =
            restoredSession.user.roles.find((r) => r !== 'BUYER') ||
            restoredSession.user.roles[0] ||
            'BUYER';
          setActiveRoleState(primaryRole);
        } else {
          setSession(null);
          setActiveRoleState(null);
        }
        setIsLoading(false);
      })
      .catch(() => {
        if (!isMounted) return;
        setSession(null);
        setActiveRoleState(null);
        setIsLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  // 2. Multi-Role Active Switcher
  const setActiveRole = useCallback(
    (role: UserRole) => {
      if (!session?.user?.roles.includes(role)) {
        throw new Error(`Cannot switch to unauthorized role: ${role}`);
      }
      setActiveRoleState(role);
    },
    [session?.user?.roles],
  );

  // 3. Sign In
  const signIn = useCallback(async (email: string, password: string) => {
    setIsLoading(true);
    try {
      const newSession = await authService.signInWithPassword(email, password);
      setSession(newSession);
      if (newSession.user) {
        const primaryRole =
          newSession.user.roles.find((r) => r !== 'BUYER') ||
          newSession.user.roles[0] ||
          'BUYER';
        setActiveRoleState(primaryRole);
      }
    } finally {
      setIsLoading(false);
    }
  }, []);

  // 4. Register
  const register = useCallback(async (payload: RegisterPayload) => {
    setIsLoading(true);
    try {
      const newSession = await authService.register(payload);
      setSession(newSession);
      if (newSession.user) {
        setActiveRoleState(payload.roleType as UserRole);
      }
    } finally {
      setIsLoading(false);
    }
  }, []);

  // 5. Sign Out
  const signOut = useCallback(async () => {
    setIsLoading(true);
    try {
      await authService.signOut();
    } finally {
      setSession(null);
      setActiveRoleState(null);
      setIsLoading(false);
    }
  }, []);

  // 6. Refresh User Profile
  const refreshUser = useCallback(async () => {
    if (!session?.accessToken) return;
    try {
      const updatedUser = await authService.fetchCurrentUser(session.accessToken);
      setSession((prev) => (prev ? { ...prev, user: updatedUser } : null));
    } catch {
      // Keep existing session state on refresh failure
    }
  }, [session]);

  const value = useMemo<AuthContextValue>(
    () => ({
      user: session?.user ?? null,
      session,
      activeRole,
      isLoading,
      isAuthenticated: Boolean(session?.user && session?.accessToken),
      setActiveRole,
      signIn,
      register,
      signOut,
      refreshUser,
    }),
    [session, activeRole, isLoading, setActiveRole, signIn, register, signOut, refreshUser],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
