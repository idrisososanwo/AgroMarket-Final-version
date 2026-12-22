/**
 * Client-Side Authentication and Registration Validation
 *
 * Strictly mirrors server-side validation rules in AgroMarket backend:
 * - Phone numbers must be valid Nigerian mobile lines (+234 / 080 / 070 / 081 / 090 / 091).
 * - Normalized to E.164 international format (+234...).
 * - Passwords must be at least 8 characters.
 * - States must match the 36 Nigerian states + FCT Abuja.
 * - STRICT ANTI-ADMIN GUARD: Rejects any attempt to self-assign ADMIN privileges.
 */

import { NIGERIAN_STATES } from '@/constants/states';
import { SELF_ASSIGNABLE_ROLES, SelfAssignableRole } from '@/constants/roles';
import { RegisterPayload } from '@/types/auth';

const NIGERIAN_PHONE_REGEX = /^(?:\+234|234|0)(?:70|80|81|90|91|80|70)\d{8}$/;

export function isValidNigerianPhone(phone: string): boolean {
  const cleaned = phone.replace(/[\s\-()]/g, '');
  return NIGERIAN_PHONE_REGEX.test(cleaned);
}

export function normalizeNigerianPhone(phone: string): string {
  const cleaned = phone.replace(/[\s\-()]/g, '');
  if (cleaned.startsWith('+234')) {
    return cleaned;
  }
  if (cleaned.startsWith('234')) {
    return `+${cleaned}`;
  }
  if (cleaned.startsWith('0')) {
    return `+234${cleaned.slice(1)}`;
  }
  return cleaned;
}

export function isValidEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email.trim().toLowerCase());
}

export interface ValidationResult {
  isValid: boolean;
  errors: Record<string, string>;
}

export function validateLogin(email: string, password: string): ValidationResult {
  const errors: Record<string, string> = {};

  if (!email || !email.trim()) {
    errors.email = 'Email address is required.';
  } else if (!isValidEmail(email)) {
    errors.email = 'Please enter a valid email address.';
  }

  if (!password) {
    errors.password = 'Password is required.';
  } else if (password.length < 8) {
    errors.password = 'Password must be at least 8 characters.';
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
}

export function validateRegistration(data: RegisterPayload): ValidationResult {
  const errors: Record<string, string> = {};

  // 1. Full Name
  if (!data.fullName || data.fullName.trim().length < 2) {
    errors.fullName = 'Full name must be at least 2 characters.';
  } else if (data.fullName.length > 150) {
    errors.fullName = 'Full name must not exceed 150 characters.';
  }

  // 2. Email
  if (!data.email || !data.email.trim()) {
    errors.email = 'Email address is required.';
  } else if (!isValidEmail(data.email)) {
    errors.email = 'Please enter a valid email address.';
  }

  // 3. Phone
  if (!data.phone || !data.phone.trim()) {
    errors.phone = 'Phone number is required.';
  } else if (!isValidNigerianPhone(data.phone)) {
    errors.phone = 'Please enter a valid Nigerian mobile phone number (e.g. 08012345678).';
  }

  // 4. Password
  if (!data.password) {
    errors.password = 'Password is required.';
  } else if (data.password.length < 8) {
    errors.password = 'Password must be at least 8 characters.';
  }

  // 5. State
  if (!data.state || !(NIGERIAN_STATES as readonly string[]).includes(data.state)) {
    errors.state = 'Please select a valid Nigerian state.';
  }

  // 6. LGA
  if (!data.lga || !data.lga.trim()) {
    errors.lga = 'Local Government Area (LGA) is required.';
  }

  // 7. STRICT ANTI-ADMIN SELF-PROMOTION GUARD
  const requestedRoles: string[] = [data.roleType, ...(data.additionalRoles || [])];
  if (requestedRoles.some((r) => String(r).toUpperCase() === 'ADMIN')) {
    errors.roleType = 'Self-assignment of the ADMIN role is strictly forbidden.';
  }

  // 8. Verify all requested roles are valid self-assignable roles
  for (const role of requestedRoles) {
    if (!(SELF_ASSIGNABLE_ROLES as readonly string[]).includes(role as SelfAssignableRole)) {
      errors.roleType = `Invalid role '${role}'. Permitted roles: ${SELF_ASSIGNABLE_ROLES.join(', ')}`;
    }
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
}
