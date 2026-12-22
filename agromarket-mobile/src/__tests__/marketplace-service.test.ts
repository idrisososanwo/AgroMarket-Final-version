import { describe, it, expect, vi, beforeEach } from 'vitest';
import { marketplaceService } from '../features/marketplace/services/marketplaceService';
import { ApiError } from '../types/api';
import { MARKETPLACE_CATEGORIES, formatNGN } from '../constants/categories';
import {
  getMarketplaceFilterKey,
  isListingDetailStale,
  mergePaginatedListings,
} from '../features/marketplace/utils/listingState';
import { MarketplaceListingDetail, MarketplaceListingSummary } from '../types/marketplace';

describe('Marketplace Service', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  describe('getListings', () => {
    it('requests default endpoint without query parameters when filters are empty', async () => {
      const mockData = {
        listings: [],
        pagination: {
          page: 1,
          limit: 12,
          totalCount: 0,
          totalPages: 0,
          hasNextPage: false,
          hasPrevPage: false,
        },
      };

      const mockFetch = vi.fn().mockResolvedValue({
        ok: true,
        headers: { get: () => 'application/json' },
        json: async () => ({ success: true, data: mockData }),
      });
      globalThis.fetch = mockFetch;

      const result = await marketplaceService.getListings();

      expect(mockFetch).toHaveBeenCalledTimes(1);
      const [calledUrl, calledInit] = mockFetch.mock.calls[0];
      expect(calledUrl).toContain('/api/v1/marketplace/listings');
      expect(calledUrl).not.toContain('?');
      expect(calledInit.method).toBe('GET');
      expect(result).toEqual(mockData);
    });

    it('parses aligned listing summary fields including nullable farm and imageUrl', async () => {
      const mockData = {
        listings: [
          {
            id: 'c1d2e3f4-5a6b-7c8d-9e0f-1a2b3c4d5e6f',
            title: 'Fresh White Garri (50kg Bag)',
            description: null,
            pricePerUnit: 42000,
            currency: 'NGN',
            unit: '50kg Bag',
            minimumOrderQuantity: 2,
            state: 'Ogun',
            lga: 'Ijebu Ode',
            status: 'ACTIVE',
            isVerified: true,
            createdAt: '2026-10-15T08:30:00Z',
            updatedAt: '2026-10-15T08:30:00Z',
            imageUrl: null,
            product: {
              id: 'b2c3d4e5-f6a7-8b9c-0d1e-2f3a4b5c6d7e',
              name: 'White Garri',
              slug: 'white-garri',
            },
            category: {
              id: 'a0000000-0000-0000-0000-000000000002',
              name: 'Roots & Tubers',
            },
            inventory: {
              quantityAvailable: 120,
              quantityOnHand: 150,
              inStock: true,
            },
            seller: {
              id: 'e4b5c7a1-8d2e-4f3a-9c6b-1a2b3c4d5e6f',
              fullName: 'Alaba Johnson',
              isVerified: true,
            },
            farm: null,
          },
        ],
        pagination: {
          page: 1,
          limit: 12,
          totalCount: 25,
          totalPages: 3,
          hasNextPage: true,
          hasPrevPage: false,
        },
      };

      globalThis.fetch = vi.fn().mockResolvedValue({
        ok: true,
        headers: { get: () => 'application/json' },
        json: async () => ({ success: true, data: mockData }),
      });

      const result = await marketplaceService.getListings({ page: 1 });
      expect(result.listings).toHaveLength(1);
      expect(result.listings[0].pricePerUnit).toBe(42000);
      expect(result.listings[0].minimumOrderQuantity).toBe(2);
      expect(result.listings[0].imageUrl).toBeNull();
      expect(result.listings[0].farm).toBeNull();
      expect(result.listings[0].seller.fullName).toBe('Alaba Johnson');
      expect(result.listings[0].inventory.inStock).toBe(true);
      expect(result.pagination.hasNextPage).toBe(true);
      expect(result.pagination.hasPrevPage).toBe(false);
    });

    it('serializes all supported filter parameters and omits "all" sentinel values', async () => {
      const mockFetch = vi.fn().mockResolvedValue({
        ok: true,
        headers: { get: () => 'application/json' },
        json: async () => ({
          success: true,
          data: {
            listings: [],
            pagination: {
              page: 2,
              limit: 10,
              totalCount: 20,
              totalPages: 2,
              hasNextPage: false,
              hasPrevPage: true,
            },
          },
        }),
      });
      globalThis.fetch = mockFetch;

      await marketplaceService.getListings({
        page: 2,
        limit: 10,
        search: 'White Maize',
        category: 'grains-cereals',
        state: 'Kano',
        lga: 'Dala',
        minPrice: 500,
        maxPrice: 2000,
        sort: 'price_asc',
      });

      expect(mockFetch).toHaveBeenCalledTimes(1);
      const [calledUrl] = mockFetch.mock.calls[0];
      const url = new URL(calledUrl, 'http://localhost');

      expect(url.searchParams.get('page')).toBe('2');
      expect(url.searchParams.get('limit')).toBe('10');
      expect(url.searchParams.get('search')).toBe('White Maize');
      expect(url.searchParams.get('category')).toBe('grains-cereals');
      expect(url.searchParams.get('state')).toBe('Kano');
      expect(url.searchParams.get('lga')).toBe('Dala');
      expect(url.searchParams.get('minPrice')).toBe('500');
      expect(url.searchParams.get('maxPrice')).toBe('2000');
      expect(url.searchParams.get('sort')).toBe('price_asc');

      await marketplaceService.getListings({ category: 'all', state: 'all' });
      const [allUrl] = mockFetch.mock.calls[1];
      expect(allUrl).not.toContain('category=');
      expect(allUrl).not.toContain('state=');
    });

    it('throws MALFORMED_RESPONSE ApiError when payload shape is invalid', async () => {
      globalThis.fetch = vi.fn().mockResolvedValue({
        ok: true,
        headers: { get: () => 'application/json' },
        json: async () => ({ success: true, data: { unexpected: true } }),
      });

      await expect(marketplaceService.getListings()).rejects.toMatchObject({
        code: 'MALFORMED_RESPONSE',
        status: 502,
      });
    });

    it('propagates ApiError when server returns an error response', async () => {
      globalThis.fetch = vi.fn().mockResolvedValue({
        ok: false,
        status: 429,
        headers: { get: () => 'application/json' },
        json: async () => ({
          success: false,
          error: 'Rate limit exceeded. Try again in 60 seconds.',
          code: 'RATE_LIMITED',
        }),
      });

      await expect(marketplaceService.getListings()).rejects.toThrow(ApiError);
      await expect(marketplaceService.getListings()).rejects.toMatchObject({
        status: 429,
        code: 'RATE_LIMITED',
      });
    });
  });

  describe('getListingById', () => {
    it('throws error when listing ID is blank or missing', async () => {
      await expect(marketplaceService.getListingById('')).rejects.toThrow('Listing ID is required');
      await expect(marketplaceService.getListingById('   ')).rejects.toThrow('Listing ID is required');
    });

    it('fetches single listing by UUID and unwraps aligned detail record', async () => {
      const mockListing = {
        id: '99999999-9999-9999-9999-999999999999',
        title: 'Premium Soybeans',
        description: 'Cleaned and bagged Grade A soybeans.',
        pricePerUnit: 25000,
        currency: 'NGN',
        unit: '100kg Bag',
        minimumOrderQuantity: 1,
        state: 'Benue',
        lga: 'Makurdi',
        pickupAddress: 'Wurukum Market Depot',
        status: 'ACTIVE',
        isVerified: true,
        createdAt: '2026-10-21T00:00:00Z',
        updatedAt: '2026-10-21T00:00:00Z',
        imageUrl: 'https://example.com/soybeans.jpg',
        images: ['https://example.com/soybeans.jpg'],
        product: {
          id: 'b0000000-0000-0000-0000-000000000010',
          name: 'Soybeans',
          slug: 'soybeans',
        },
        category: {
          id: 'a0000000-0000-0000-0000-000000000005',
          name: 'Legumes & Pulses',
        },
        inventory: {
          quantityAvailable: 50,
          quantityOnHand: 50,
          inStock: true,
        },
        seller: {
          id: '88888888-8888-8888-8888-888888888888',
          fullName: 'Benue Agri Producer',
          isVerified: true,
        },
        farm: {
          name: 'Benue Valley Farms',
        },
      };

      const mockFetch = vi.fn().mockResolvedValue({
        ok: true,
        headers: { get: () => 'application/json' },
        json: async () => ({
          success: true,
          data: { listing: mockListing },
        }),
      });
      globalThis.fetch = mockFetch;

      const listing = await marketplaceService.getListingById('99999999-9999-9999-9999-999999999999');

      expect(mockFetch).toHaveBeenCalledTimes(1);
      const [calledUrl] = mockFetch.mock.calls[0];
      expect(calledUrl).toContain('/api/v1/marketplace/listings/99999999-9999-9999-9999-999999999999');
      expect(listing).toEqual(mockListing);
      expect(listing.images).toEqual(['https://example.com/soybeans.jpg']);
      expect((listing.seller as unknown as Record<string, unknown>).email).toBeUndefined();
      expect((listing.seller as unknown as Record<string, unknown>).phone).toBeUndefined();
    });

    it('throws MALFORMED_RESPONSE when detail payload lacks listing object', async () => {
      globalThis.fetch = vi.fn().mockResolvedValue({
        ok: true,
        headers: { get: () => 'application/json' },
        json: async () => ({ success: true, data: {} }),
      });

      await expect(
        marketplaceService.getListingById('99999999-9999-9999-9999-999999999999')
      ).rejects.toMatchObject({
        code: 'MALFORMED_RESPONSE',
        status: 502,
      });
    });

    it('propagates 404 ApiError when listing is not found or inactive', async () => {
      globalThis.fetch = vi.fn().mockResolvedValue({
        ok: false,
        status: 404,
        headers: { get: () => 'application/json' },
        json: async () => ({
          success: false,
          error: 'Marketplace listing not found or is no longer active',
          code: 'NOT_FOUND',
        }),
      });

      await expect(
        marketplaceService.getListingById('00000000-0000-0000-0000-000000000000')
      ).rejects.toMatchObject({
        status: 404,
        code: 'NOT_FOUND',
      });
    });
  });

  describe('Category & Currency Helpers', () => {
    it('excludes equipment, services, and pork from produce categories', () => {
      const slugs = MARKETPLACE_CATEGORIES.map((c) => c.slug);
      expect(slugs).toContain('grains-cereals');
      expect(slugs).toContain('roots-tubers');
      expect(slugs).not.toContain('equipment');
      expect(slugs).not.toContain('services');
      expect(slugs.join(' ')).not.toMatch(/pork|swine|pig/i);
    });

    it('formats NGN amounts safely including null/undefined', () => {
      expect(formatNGN(42000)).toBe('₦42,000');
      expect(formatNGN(null)).toBe('₦0');
      expect(formatNGN(undefined)).toBe('₦0');
    });
  });

  describe('Phase 4B.2 Pagination, Filter & Stale-Detail State Helpers', () => {
    const makeSummary = (id: string, title: string): MarketplaceListingSummary => ({
      id,
      title,
      description: null,
      pricePerUnit: 10000,
      currency: 'NGN',
      unit: '50kg Bag',
      minimumOrderQuantity: 1,
      state: 'Ogun',
      lga: 'Abeokuta South',
      status: 'ACTIVE',
      isVerified: true,
      createdAt: '2026-10-21T00:00:00Z',
      updatedAt: '2026-10-21T00:00:00Z',
      imageUrl: null,
      product: { id: 'p1', name: 'White Maize', slug: 'white-maize' },
      category: { id: 'c1', name: 'Grains & Cereals' },
      inventory: { quantityAvailable: 10, quantityOnHand: 10, inStock: true },
      seller: { id: 's1', fullName: 'Farmer A', isVerified: true },
      farm: null,
    });

    it('deduplicates duplicate listing IDs across pages while preserving order', () => {
      const page1 = [makeSummary('id-1', 'First'), makeSummary('id-2', 'Second')];
      const page2 = [makeSummary('id-2', 'Second Duplicate'), makeSummary('id-3', 'Third')];

      const merged = mergePaginatedListings(page1, page2, 2);
      expect(merged.map((l) => l.id)).toEqual(['id-1', 'id-2', 'id-3']);
      expect(merged[1].title).toBe('Second');
    });

    it('replaces existing listings when targetPage is 1 (filter/search reset)', () => {
      const existing = [makeSummary('id-1', 'Old')];
      const incoming = [makeSummary('id-4', 'New'), makeSummary('id-4', 'New Dup')];

      const merged = mergePaginatedListings(existing, incoming, 1);
      expect(merged.map((l) => l.id)).toEqual(['id-4']);
    });

    it('detects filter changes cleanly via getMarketplaceFilterKey', () => {
      const k1 = getMarketplaceFilterKey({ category: 'all', state: 'all', sort: 'newest' });
      const k2 = getMarketplaceFilterKey({ category: 'grains-cereals', state: 'all', sort: 'newest' });
      const k3 = getMarketplaceFilterKey({ category: 'grains-cereals', state: 'Kano', minPrice: 1000 });
      expect(k1).not.toBe(k2);
      expect(k2).not.toBe(k3);
    });

    it('handles rapid successive search requests without letting slower responses win', async () => {
      let resolveFirst!: (val: unknown) => void;
      const firstPromise = new Promise((res) => {
        resolveFirst = res;
      });

      const mockFetch = vi
        .fn()
        .mockImplementationOnce(() => firstPromise)
        .mockResolvedValueOnce({
          ok: true,
          headers: { get: () => 'application/json' },
          json: async () => ({
            success: true,
            data: {
              listings: [makeSummary('new-id', 'Yellow Maize')],
              pagination: {
                page: 1,
                limit: 12,
                totalCount: 1,
                totalPages: 1,
                hasNextPage: false,
                hasPrevPage: false,
              },
            },
          }),
        });
      globalThis.fetch = mockFetch;

      let activeRequestId = 0;
      const req1Id = ++activeRequestId;
      const p1 = marketplaceService.getListings({ search: 'White' });

      const req2Id = ++activeRequestId;
      const p2 = marketplaceService.getListings({ search: 'Yellow' });

      const res2 = await p2;
      expect(req2Id).toBe(activeRequestId);
      expect(res2.listings[0].id).toBe('new-id');

      resolveFirst({
        ok: true,
        headers: { get: () => 'application/json' },
        json: async () => ({
          success: true,
          data: {
            listings: [makeSummary('old-id', 'White Maize')],
            pagination: {
              page: 1,
              limit: 12,
              totalCount: 1,
              totalPages: 1,
              hasNextPage: false,
              hasPrevPage: false,
            },
          },
        }),
      });

      await p1;
      expect(req1Id).not.toBe(activeRequestId);
    });

    it('flags stale listing detail immediately when navigating between two listing IDs', () => {
      const listingA: MarketplaceListingDetail = {
        ...makeSummary('listing-a', 'Yam Tubers'),
        pickupAddress: 'Benue Depot',
        images: [],
      };

      expect(isListingDetailStale(listingA, 'listing-a', 'listing-a')).toBe(false);
      expect(isListingDetailStale(listingA, 'listing-b', 'listing-a')).toBe(true);
      expect(isListingDetailStale(null, 'listing-b', 'listing-b')).toBe(false);
    });

    it('supports retry recovery after a failed listing detail request', async () => {
      const mockFetch = vi
        .fn()
        .mockResolvedValueOnce({
          ok: false,
          status: 500,
          headers: { get: () => 'application/json' },
          json: async () => ({
            success: false,
            error: 'Temporary server error',
            code: 'INTERNAL_SERVER_ERROR',
          }),
        })
        .mockResolvedValueOnce({
          ok: true,
          headers: { get: () => 'application/json' },
          json: async () => ({
            success: true,
            data: {
              listing: {
                ...makeSummary('listing-retry', 'Catfish'),
                pickupAddress: null,
                images: [],
              },
            },
          }),
        });
      globalThis.fetch = mockFetch;

      await expect(marketplaceService.getListingById('listing-retry')).rejects.toMatchObject({
        status: 500,
        code: 'INTERNAL_SERVER_ERROR',
      });

      const retried = await marketplaceService.getListingById('listing-retry');
      expect(retried.id).toBe('listing-retry');
    });
  });
});
