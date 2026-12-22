/**
 * AgroMarket Mobile Marketplace Service
 * Provides typed, secure client methods for querying marketplace listings
 * via the versioned /api/v1/marketplace/* backend endpoints.
 */

import { apiClient } from '@/lib/api/client';
import { ApiError } from '@/types/api';
import {
  MarketplaceFilterParams,
  MarketplaceListingDetail,
  PaginatedMarketplaceResponse,
} from '@/types/marketplace';

export const marketplaceService = {
  /**
   * Retrieves paginated marketplace listings with optional filtering and sorting.
   */
  async getListings(
    filters: MarketplaceFilterParams = {}
  ): Promise<PaginatedMarketplaceResponse> {
    const params = new URLSearchParams();

    if (filters.page !== undefined && filters.page > 0) {
      params.set('page', String(filters.page));
    }
    if (filters.limit !== undefined && filters.limit > 0) {
      params.set('limit', String(filters.limit));
    }
    if (filters.search && filters.search.trim()) {
      params.set('search', filters.search.trim());
    }
    if (filters.category && filters.category.trim() && filters.category !== 'all') {
      params.set('category', filters.category.trim());
    }
    if (filters.state && filters.state.trim() && filters.state !== 'all') {
      params.set('state', filters.state.trim());
    }
    if (filters.lga && filters.lga.trim() && filters.lga !== 'all') {
      params.set('lga', filters.lga.trim());
    }
    if (filters.minPrice !== undefined && filters.minPrice >= 0) {
      params.set('minPrice', String(filters.minPrice));
    }
    if (filters.maxPrice !== undefined && filters.maxPrice > 0) {
      params.set('maxPrice', String(filters.maxPrice));
    }
    if (filters.sort) {
      params.set('sort', filters.sort);
    }

    const queryString = params.toString();
    const endpoint = queryString
      ? `/api/v1/marketplace/listings?${queryString}`
      : '/api/v1/marketplace/listings';

    const data = await apiClient<PaginatedMarketplaceResponse>(endpoint, {
      method: 'GET',
    });

    if (
      !data ||
      typeof data !== 'object' ||
      !Array.isArray(data.listings) ||
      !data.pagination ||
      typeof data.pagination !== 'object'
    ) {
      throw new ApiError(
        'Received an unexpected response from the marketplace service.',
        'MALFORMED_RESPONSE',
        502
      );
    }

    return data;
  },

  /**
   * Retrieves full details for a single active marketplace listing by ID.
   */
  async getListingById(id: string): Promise<MarketplaceListingDetail> {
    if (!id || !id.trim()) {
      throw new Error('Listing ID is required');
    }

    const data = await apiClient<{ listing?: MarketplaceListingDetail }>(
      `/api/v1/marketplace/listings/${encodeURIComponent(id.trim())}`,
      {
        method: 'GET',
      }
    );

    if (!data || typeof data !== 'object' || !data.listing || typeof data.listing.id !== 'string') {
      throw new ApiError(
        'Listing details could not be loaded due to an unexpected server response.',
        'MALFORMED_RESPONSE',
        502
      );
    }

    return data.listing;
  },
};
