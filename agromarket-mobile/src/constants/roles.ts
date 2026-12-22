/**
 * AgroMarket User Role Definitions and Metadata
 *
 * Strict Security Invariant:
 * ADMIN is an authoritative, platform-granted role. It can NEVER be self-assigned
 * during registration or profile updates.
 */

export const USER_ROLES = [
  'BUYER',
  'FARMER',
  'BUSINESS',
  'SERVICE_PROVIDER',
  'EQUIPMENT_OWNER',
  'JOB_SEEKER',
  'EXPERT',
  'ADMIN',
] as const;

export type UserRole = (typeof USER_ROLES)[number];

/**
 * Roles permitted for user selection during registration.
 * ADMIN is strictly excluded.
 */
export const SELF_ASSIGNABLE_ROLES = [
  'BUYER',
  'FARMER',
  'BUSINESS',
  'SERVICE_PROVIDER',
  'EQUIPMENT_OWNER',
  'JOB_SEEKER',
  'EXPERT',
] as const;

export type SelfAssignableRole = (typeof SELF_ASSIGNABLE_ROLES)[number];

export interface RoleMetadata {
  code: UserRole;
  label: string;
  shortDescription: string;
  badgeBg: string;
  badgeText: string;
}

export const ROLE_DEFINITIONS: Record<UserRole, RoleMetadata> = {
  BUYER: {
    code: 'BUYER',
    label: 'Buyer / Consumer',
    shortDescription: 'Purchase fresh farm produce, groceries, and bulk commodities.',
    badgeBg: '#f0fdf4',
    badgeText: '#15803d',
  },
  FARMER: {
    code: 'FARMER',
    label: 'Farmer / Grower',
    shortDescription: 'Sell crops, livestock, and harvest yields directly to wholesale and retail buyers.',
    badgeBg: '#ecfdf5',
    badgeText: '#047857',
  },
  BUSINESS: {
    code: 'BUSINESS',
    label: 'Agri-Business / Off-taker',
    shortDescription: 'Procure agricultural bulk supply, post commercial contracts, and hire labor.',
    badgeBg: '#eff6ff',
    badgeText: '#1d4ed8',
  },
  SERVICE_PROVIDER: {
    code: 'SERVICE_PROVIDER',
    label: 'Service Provider / Logistics',
    shortDescription: 'Provide transport, warehousing, veterinary, extension, or agronomy services.',
    badgeBg: '#faf5ff',
    badgeText: '#7e22ce',
  },
  EQUIPMENT_OWNER: {
    code: 'EQUIPMENT_OWNER',
    label: 'Equipment Owner',
    shortDescription: 'Rent tractors, harvesters, irrigation systems, and agricultural implements.',
    badgeBg: '#fff7ed',
    badgeText: '#c2410c',
  },
  JOB_SEEKER: {
    code: 'JOB_SEEKER',
    label: 'Job Seeker / Farm Labor',
    shortDescription: 'Find farm operations, harvesting, processing, and management opportunities.',
    badgeBg: '#fefce8',
    badgeText: '#a16207',
  },
  EXPERT: {
    code: 'EXPERT',
    label: 'Agronomy Expert / Consultant',
    shortDescription: 'Offer technical agronomic guidance, soil testing, and advisory consultation.',
    badgeBg: '#f0fdfa',
    badgeText: '#0f766e',
  },
  ADMIN: {
    code: 'ADMIN',
    label: 'Platform Administrator',
    shortDescription: 'Oversee dispute resolution, platform governance, and marketplace compliance.',
    badgeBg: '#fef2f2',
    badgeText: '#b91c1c',
  },
};
