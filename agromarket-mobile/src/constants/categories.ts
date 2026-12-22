/**
 * Canonical AgroMarket Produce Categories
 * Slugs match `public.categories.slug` in Supabase PostgreSQL.
 * Strictly excludes pork/swine. Equipment & services are not produce categories.
 */

export interface MarketplaceCategoryOption {
  slug: string;
  label: string;
  icon: string;
}

export const MARKETPLACE_CATEGORIES: readonly MarketplaceCategoryOption[] = [
  { slug: 'all', label: 'All Produce', icon: '🌾' },
  { slug: 'grains-cereals', label: 'Grains & Cereals', icon: '🌽' },
  { slug: 'roots-tubers', label: 'Roots & Tubers', icon: '🍠' },
  { slug: 'vegetables', label: 'Vegetables', icon: '🍅' },
  { slug: 'fruits', label: 'Fruits', icon: '🥭' },
  { slug: 'legumes-pulses', label: 'Legumes & Pulses', icon: '🫘' },
  { slug: 'oil-seeds-tree-crops', label: 'Oil Seeds & Tree Crops', icon: '🌴' },
  { slug: 'livestock-poultry', label: 'Livestock & Poultry', icon: '🐄' },
  { slug: 'fishery-aquaculture', label: 'Fishery & Aquaculture', icon: '🐟' },
] as const;

/**
 * Formats an NGN numeric amount for display in the Nigerian marketplace.
 */
export function formatNGN(amount: number | null | undefined): string {
  if (typeof amount !== 'number' || Number.isNaN(amount)) {
    return '₦0';
  }
  return `₦${Math.round(amount).toLocaleString('en-NG')}`;
}
