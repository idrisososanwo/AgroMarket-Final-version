/**
 * Supabase Client for AgroMarket Mobile
 *
 * Configured with:
 * - Hardware keystore session persistence via Expo SecureStore
 * - Auto token refresh
 * - URL detection disabled for native apps
 *
 * NEVER exposes or imports server-only keys (e.g. service_role_key).
 */

import { createClient } from '@supabase/supabase-js';
import { config } from '@/config/env';
import { ExpoSecureStoreAdapter } from './secureStore';

export const supabase = createClient(config.supabaseUrl, config.supabaseAnonKey, {
  auth: {
    storage: ExpoSecureStoreAdapter,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});
