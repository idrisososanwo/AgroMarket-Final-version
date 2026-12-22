/**
 * AgroMarket Mobile Environment Configuration
 *
 * Reads client-safe public variables prefixed with EXPO_PUBLIC_.
 * Provides typed access with fallback defaults for development.
 *
 * CRITICAL SECURITY ASSURANCES:
 * - NEVER reads or references SUPABASE_SERVICE_ROLE_KEY or payment provider secret keys.
 * - Server credentials must remain exclusively on the Next.js serverless backend.
 */

export interface MobileConfig {
  apiBaseUrl: string;
  supabaseUrl: string;
  supabaseAnonKey: string;
  appScheme: string;
  isDevelopment: boolean;
}

const DEFAULT_API_BASE_URL = 'https://agro-market-final-version-6hzc.vercel.app';
const DEFAULT_SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL || 'https://placeholder.supabase.co';
const DEFAULT_SUPABASE_ANON_KEY = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || 'placeholder-anon-key';

export const config: MobileConfig = {
  apiBaseUrl: (process.env.EXPO_PUBLIC_API_BASE_URL || DEFAULT_API_BASE_URL).replace(/\/+$/, ''),
  supabaseUrl: DEFAULT_SUPABASE_URL,
  supabaseAnonKey: DEFAULT_SUPABASE_ANON_KEY,
  appScheme: process.env.EXPO_PUBLIC_APP_SCHEME || 'agromarket',
  isDevelopment: typeof __DEV__ !== 'undefined' ? Boolean(__DEV__) : process.env.NODE_ENV !== 'production',
};
