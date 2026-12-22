/**
 * Pure state helpers for AgroMarket mobile marketplace pagination,
 * filter-change tracking, and stale-detail prevention.
 */

import {
  MarketplaceFilterParams,
  MarketplaceListingDetail,
  MarketplaceListingSummary,
} from '@/types/marketplace';

/**
 * Merges paginated listings while deduplicating by listing ID and preserving order.
 */
export function mergePaginatedListings(
  existing: readonly MarketplaceListingSummary[],
  incoming: readonly MarketplaceListingSummary[],
  targetPage: number
): MarketplaceListingSummary[] {
  const seen = new Set<string>();
  const merged: MarketplaceListingSummary[] = [];

  if (targetPage > 1) {
    for (const item of existing) {
      if (!seen.has(item.id)) {
        seen.add(item.id);
        merged.push(item);
      }
    }
  }

  for (const item of incoming) {
    if (!seen.has(item.id)) {
      seen.add(item.id);
      merged.push(item);
    }
  }

  return merged;
}

/**
 * Produces a stable key representing active marketplace query filters.
 */
export function getMarketplaceFilterKey(
  filters: Pick<
    MarketplaceFilterParams,
    'search' | 'category' | 'state' | 'minPrice' | 'maxPrice' | 'sort'
  >
): string {
  return JSON.stringify({
    search: filters.search?.trim() || '',
    category: filters.category && filters.category !== 'all' ? filters.category : 'all',
    state: filters.state && filters.state !== 'all' ? filters.state : 'all',
    minPrice: filters.minPrice ?? null,
    maxPrice: filters.maxPrice ?? null,
    sort: filters.sort || 'newest',
  });
}

/**
 * Determines whether the currently held listing detail is stale for the requested ID.
 */
export function isListingDetailStale(
  listing: MarketplaceListingDetail | null,
  requestedId: string | undefined,
  resolvedId: string | null
): boolean {
  if (!requestedId) return false;
  if (resolvedId !== requestedId) return true;
  if (listing && listing.id !== requestedId) return true;
  return false;
}
