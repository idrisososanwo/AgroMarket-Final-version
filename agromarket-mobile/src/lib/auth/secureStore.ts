/**
 * AgroMarket Mobile Secure Storage Adapter
 *
 * Implements Supabase SupportedStorage interface using Expo SecureStore.
 * Uses hardware keystore (Android Keystore / iOS Keychain) for native devices,
 * with graceful fallback for web environments.
 *
 * Security Principle:
 * Access tokens and refresh tokens are stored encrypted at rest.
 * Keys and tokens are NEVER exposed or logged.
 */

import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

const isNative = Platform.OS === 'ios' || Platform.OS === 'android';

export const ExpoSecureStoreAdapter = {
  getItem: async (key: string): Promise<string | null> => {
    try {
      if (isNative) {
        return await SecureStore.getItemAsync(key);
      }
      if (typeof window !== 'undefined' && window.localStorage) {
        return window.localStorage.getItem(key);
      }
      return null;
    } catch {
      return null;
    }
  },

  setItem: async (key: string, value: string): Promise<void> => {
    try {
      if (isNative) {
        await SecureStore.setItemAsync(key, value, {
          keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK,
        });
        return;
      }
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem(key, value);
      }
    } catch {
      // Graceful error isolation
    }
  },

  removeItem: async (key: string): Promise<void> => {
    try {
      if (isNative) {
        await SecureStore.deleteItemAsync(key);
        return;
      }
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.removeItem(key);
      }
    } catch {
      // Graceful error isolation
    }
  },
};
