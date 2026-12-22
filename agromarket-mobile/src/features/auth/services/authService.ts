/**
 * AgroMarket Mobile Authentication Service
 *
 * Coordinates Supabase Auth and the AgroMarket Backend REST API:
 * 1. Supabase Auth handles identity verification and JWT issuance.
 * 2. Mobile REST API (/api/v1/auth/*) provides authoritative database profiles and roles.
 */

import { supabase } from '@/lib/auth/supabase';
import { apiClient } from '@/lib/api/client';
import {
  AuthUser,
  RegisterPayload,
  RegisterResponseData,
  MeResponseData,
  AuthSession,
} from '@/types/auth';
import { normalizeNigerianPhone } from '../validation/authValidation';

export const authService = {
  /**
   * Retrieves the authoritative profile and roles from the backend.
   */
  async fetchCurrentUser(token: string): Promise<AuthUser> {
    const data = await apiClient<MeResponseData>('/api/v1/auth/me', {
      method: 'GET',
      token,
    });
    return data.user;
  },

  /**
   * Signs in an existing user with email and password via Supabase Auth,
   * then fetches authoritative database roles from `/api/v1/auth/me`.
   */
  async signInWithPassword(email: string, password: string): Promise<AuthSession> {
    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim().toLowerCase(),
      password,
    });

    if (error || !data.session || !data.user) {
      throw new Error(error?.message || 'Failed to sign in. Please verify your credentials.');
    }

    const token = data.session.access_token;
    const user = await this.fetchCurrentUser(token);

    return {
      user,
      accessToken: token,
      refreshToken: data.session.refresh_token,
      expiresAt: data.session.expires_at,
    };
  },

  /**
   * Registers a new user via the backend endpoint `/api/v1/auth/register`.
   * Automatically signs in upon successful creation.
   */
  async register(payload: RegisterPayload): Promise<AuthSession> {
    const normalizedPayload: RegisterPayload = {
      ...payload,
      phone: normalizeNigerianPhone(payload.phone),
      email: payload.email.trim().toLowerCase(),
    };

    // 1. Call backend registration endpoint
    await apiClient<RegisterResponseData>('/api/v1/auth/register', {
      method: 'POST',
      body: normalizedPayload,
    });

    // 2. Sign in to obtain active Supabase session
    return await this.signInWithPassword(normalizedPayload.email, normalizedPayload.password);
  },

  /**
   * Retrieves the current persisted session from Supabase / SecureStore.
   */
  async getStoredSession(): Promise<AuthSession | null> {
    const {
      data: { session },
      error,
    } = await supabase.auth.getSession();

    if (error || !session) {
      return null;
    }

    try {
      const user = await this.fetchCurrentUser(session.access_token);
      return {
        user,
        accessToken: session.access_token,
        refreshToken: session.refresh_token,
        expiresAt: session.expires_at,
      };
    } catch {
      // Token might be expired or backend unreachable; attempt Supabase refresh
      const { data: refreshData, error: refreshError } = await supabase.auth.refreshSession();
      if (refreshError || !refreshData.session) {
        return null;
      }
      const refreshedUser = await this.fetchCurrentUser(refreshData.session.access_token);
      return {
        user: refreshedUser,
        accessToken: refreshData.session.access_token,
        refreshToken: refreshData.session.refresh_token,
        expiresAt: refreshData.session.expires_at,
      };
    }
  },

  /**
   * Securely signs out the user and clears hardware keystore credentials.
   */
  async signOut(): Promise<void> {
    await supabase.auth.signOut();
  },
};
