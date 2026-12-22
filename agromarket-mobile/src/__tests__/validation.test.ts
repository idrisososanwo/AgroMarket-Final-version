import { describe, it, expect } from 'vitest';
import {
  isValidNigerianPhone,
  normalizeNigerianPhone,
  isValidEmail,
  validateLogin,
  validateRegistration,
} from '../features/auth/validation/authValidation';
import { RegisterPayload } from '../types/auth';

describe('Authentication Validation', () => {
  describe('Nigerian Phone Number Validation & Normalization', () => {
    it('validates standard 11-digit local Nigerian numbers', () => {
      expect(isValidNigerianPhone('08012345678')).toBe(true);
      expect(isValidNigerianPhone('07033445566')).toBe(true);
      expect(isValidNigerianPhone('09098765432')).toBe(true);
      expect(isValidNigerianPhone('08123456789')).toBe(true);
    });

    it('validates international format (+234...) numbers', () => {
      expect(isValidNigerianPhone('+2348012345678')).toBe(true);
      expect(isValidNigerianPhone('+2349098765432')).toBe(true);
    });

    it('rejects invalid or non-Nigerian numbers', () => {
      expect(isValidNigerianPhone('12345')).toBe(false);
      expect(isValidNigerianPhone('01234567890')).toBe(false); // Invalid prefix
      expect(isValidNigerianPhone('+15551234567')).toBe(false);
      expect(isValidNigerianPhone('letters-not-numbers')).toBe(false);
    });

    it('normalizes local 080... format to international +23480... format', () => {
      expect(normalizeNigerianPhone('08012345678')).toBe('+2348012345678');
      expect(normalizeNigerianPhone('2348012345678')).toBe('+2348012345678');
      expect(normalizeNigerianPhone('+2348012345678')).toBe('+2348012345678');
    });
  });

  describe('Email Format Validation', () => {
    it('accepts valid email addresses', () => {
      expect(isValidEmail('farmer@agromarket.ng')).toBe(true);
      expect(isValidEmail('buyer.user+test@example.com')).toBe(true);
    });

    it('rejects invalid email formats', () => {
      expect(isValidEmail('not-an-email')).toBe(false);
      expect(isValidEmail('@missinguser.com')).toBe(false);
      expect(isValidEmail('missingdomain@.com')).toBe(false);
    });
  });

  describe('Login Form Validation', () => {
    it('validates correct email and password inputs', () => {
      const result = validateLogin('user@agromarket.ng', 'Secur3Passw0rd');
      expect(result.isValid).toBe(true);
      expect(result.errors).toEqual({});
    });

    it('flags missing or invalid email and short password', () => {
      const result = validateLogin('invalid-email', 'short');
      expect(result.isValid).toBe(false);
      expect(result.errors.email).toBeDefined();
      expect(result.errors.password).toBeDefined();
    });
  });

  describe('Registration Form & Strict Anti-Admin Guard', () => {
    const validBasePayload: RegisterPayload = {
      fullName: 'Alaba Johnson',
      email: 'alaba@agromarket.ng',
      phone: '08023456789',
      password: 'StrongPassword123',
      state: 'Oyo',
      lga: 'Ibarapa East',
      roleType: 'FARMER',
      additionalRoles: ['EQUIPMENT_OWNER'],
    };

    it('accepts completely valid registration payloads', () => {
      const result = validateRegistration(validBasePayload);
      expect(result.isValid).toBe(true);
      expect(result.errors).toEqual({});
    });

    it('STRICT GUARD: Rejects client-side ADMIN assignment in primary roleType', () => {
      const invalidPayload: RegisterPayload = {
        ...validBasePayload,
        // @ts-expect-error Testing runtime injection
        roleType: 'ADMIN',
      };

      const result = validateRegistration(invalidPayload);
      expect(result.isValid).toBe(false);
      expect(result.errors.roleType).toContain('ADMIN');
    });

    it('STRICT GUARD: Rejects client-side ADMIN assignment in additionalRoles', () => {
      const invalidPayload: RegisterPayload = {
        ...validBasePayload,
        // @ts-expect-error Testing runtime injection
        additionalRoles: ['ADMIN'],
      };

      const result = validateRegistration(invalidPayload);
      expect(result.isValid).toBe(false);
      expect(result.errors.roleType).toContain('ADMIN');
    });

    it('rejects invalid Nigerian states', () => {
      const invalidPayload: RegisterPayload = {
        ...validBasePayload,
        state: 'NonExistentState',
      };

      const result = validateRegistration(invalidPayload);
      expect(result.isValid).toBe(false);
      expect(result.errors.state).toContain('valid Nigerian state');
    });

    it('rejects short names and missing LGA', () => {
      const invalidPayload: RegisterPayload = {
        ...validBasePayload,
        fullName: 'A',
        lga: '',
      };

      const result = validateRegistration(invalidPayload);
      expect(result.isValid).toBe(false);
      expect(result.errors.fullName).toBeDefined();
      expect(result.errors.lga).toBeDefined();
    });
  });
});
