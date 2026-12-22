import { describe, it, expect } from 'vitest';
import {
  USER_ROLES,
  SELF_ASSIGNABLE_ROLES,
  ROLE_DEFINITIONS,
  UserRole,
} from '../constants/roles';
import { AuthUser } from '../types/auth';

describe('Multi-Role Architecture & Active Role Switching', () => {
  it('defines all 8 AgroMarket platform roles', () => {
    expect(USER_ROLES).toHaveLength(8);
    expect(USER_ROLES).toContain('BUYER');
    expect(USER_ROLES).toContain('FARMER');
    expect(USER_ROLES).toContain('BUSINESS');
    expect(USER_ROLES).toContain('SERVICE_PROVIDER');
    expect(USER_ROLES).toContain('EQUIPMENT_OWNER');
    expect(USER_ROLES).toContain('JOB_SEEKER');
    expect(USER_ROLES).toContain('EXPERT');
    expect(USER_ROLES).toContain('ADMIN');
  });

  it('strictly excludes ADMIN from self-assignable roles', () => {
    expect(SELF_ASSIGNABLE_ROLES).not.toContain('ADMIN');
    expect(SELF_ASSIGNABLE_ROLES).toHaveLength(7);
  });

  it('provides complete UI metadata for every role', () => {
    for (const role of USER_ROLES) {
      const meta = ROLE_DEFINITIONS[role];
      expect(meta).toBeDefined();
      expect(meta.label).toBeTruthy();
      expect(meta.shortDescription).toBeTruthy();
      expect(meta.badgeBg).toBeTruthy();
      expect(meta.badgeText).toBeTruthy();
    }
  });

  describe('Active Role Switching Logic', () => {
    const multiRoleUser: AuthUser = {
      id: 'test-user-id',
      email: 'multi@agromarket.ng',
      fullName: 'Chief Emeka Adebayo',
      phone: '+2348012345678',
      state: 'Ogun',
      lga: 'Abeokuta South',
      roles: ['BUYER', 'FARMER', 'EQUIPMENT_OWNER'],
      isVerified: true,
      isOnboarded: true,
      createdAt: '2026-01-01T00:00:00Z',
    };

    function switchActiveRole(user: AuthUser, requestedRole: UserRole): UserRole {
      if (!user.roles.includes(requestedRole)) {
        throw new Error(`Cannot switch to unauthorized role: ${requestedRole}`);
      }
      return requestedRole;
    }

    it('allows switching between roles authoritatively possessed by the user', () => {
      expect(switchActiveRole(multiRoleUser, 'FARMER')).toBe('FARMER');
      expect(switchActiveRole(multiRoleUser, 'EQUIPMENT_OWNER')).toBe('EQUIPMENT_OWNER');
      expect(switchActiveRole(multiRoleUser, 'BUYER')).toBe('BUYER');
    });

    it('rejects switching to roles not granted to the user', () => {
      expect(() => switchActiveRole(multiRoleUser, 'ADMIN')).toThrow(
        'Cannot switch to unauthorized role: ADMIN',
      );
      expect(() => switchActiveRole(multiRoleUser, 'EXPERT')).toThrow(
        'Cannot switch to unauthorized role: EXPERT',
      );
    });
  });
});
