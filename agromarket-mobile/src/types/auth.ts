/**
 * AgroMarket Mobile Authentication Types
 * Strictly mirrors the backend contracts in `src/types/auth.ts` and `/api/v1/auth/*`.
 */

import { UserRole, SelfAssignableRole } from '@/constants/roles';

export type ProviderSubtype = 'EQUIPMENT_OWNER' | 'SERVICE_PROVIDER' | 'BUSINESS';

export interface AuthUser {
  id: string;
  email: string | null;
  phone: string | null;
  fullName: string | null;
  state: string | null;
  lga: string | null;
  roles: UserRole[];
  isVerified: boolean;
  isOnboarded: boolean;
  createdAt: string;
}

export interface RegisterPayload {
  fullName: string;
  phone: string;
  email: string;
  password: string;
  state: string;
  lga: string;
  roleType: SelfAssignableRole;
  providerSubtype?: ProviderSubtype;
  additionalRoles?: SelfAssignableRole[];
  farmName?: string;
  produceTypes?: string;
  businessName?: string;
  servicesOffered?: string;
  bio?: string;
}

export interface RegisterResponseData {
  user: {
    id: string;
    email: string;
    fullName: string;
    phone: string;
    state: string;
    lga: string;
    roles: UserRole[];
    isOnboarded: boolean;
  };
  message: string;
}

export interface MeResponseData {
  user: AuthUser;
}

export interface AuthSession {
  user: AuthUser | null;
  accessToken: string | null;
  refreshToken: string | null;
  expiresAt?: number;
}
