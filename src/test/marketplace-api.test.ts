import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";
import { GET as getListingsHandler } from "@/app/api/v1/marketplace/listings/route";
import { GET as getListingDetailHandler } from "@/app/api/v1/marketplace/listings/[id]/route";
import { resetRateLimitStore } from "@/lib/rate-limit";
import * as marketplaceQueries from "@/features/marketplace/queries";
import { MarketplaceListing } from "@/features/marketplace/types";

// Mock the marketplace queries module so we can test route behaviors with precision
vi.mock("@/features/marketplace/queries", () => ({
  getMarketplaceListings: vi.fn(),
  getMarketplaceListingById: vi.fn(),
}));

const mockPublicListing: MarketplaceListing = {
  id: "c1d2e3f4-5a6b-7c8d-9e0f-1a2b3c4d5e6f",
  sellerId: "e4b5c7a1-8d2e-4f3a-9c6b-1a2b3c4d5e6f",
  productId: "b2c3d4e5-f6a7-8b9c-0d1e-2f3a4b5c6d7e",
  farmId: "f3a4b5c6-d7e8-9f0a-1b2c-3d4e5f6a7b8c",
  title: "Fresh White Garri (50kg Bag)",
  description: "Crisp, sand-free processed white garri from Ijebu.",
  pricePerUnit: 42000,
  currency: "NGN",
  unit: "bag",
  minimumOrderQuantity: 2,
  state: "Ogun",
  lga: "Ijebu Ode",
  pickupAddress: "Depot 4, Along Sagamu-Benin Expressway",
  status: "ACTIVE",
  isVerified: true,
  createdAt: "2026-10-15T08:30:00Z",
  updatedAt: "2026-10-15T08:30:00Z",
  productName: "White Garri",
  productSlug: "white-garri",
  categoryId: "a1b2c3d4-e5f6-7890-abcd-ef0123456789",
  categoryName: "Tubers & Roots",
  quantityOnHand: 150,
  quantityReserved: 30,
  quantityAvailable: 120,
  sellerName: "Alaba Johnson",
  sellerPhone: "+2348023456789", // internal field - MUST NOT leak into API response
  sellerVerified: true,
  farmName: "Johnson Integrated Farms",
  imageUrl: "https://example.com/garri.jpg",
  images: ["https://example.com/garri.jpg", "https://example.com/garri-2.jpg"],
};

describe("Phase 4A: Marketplace API Endpoints (/api/v1/marketplace/*)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    resetRateLimitStore();
  });

  // 1. Successful paginated listing retrieval
  it("1. retrieves paginated active marketplace listings successfully", async () => {
    vi.mocked(marketplaceQueries.getMarketplaceListings).mockResolvedValue({
      listings: [mockPublicListing],
      totalCount: 1,
      page: 1,
      limit: 12,
      totalPages: 1,
    });

    const req = new NextRequest("http://localhost:3000/api/v1/marketplace/listings?page=1&limit=12");
    const res = await getListingsHandler(req);
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json.success).toBe(true);
    expect(json.data.listings).toHaveLength(1);
    expect(json.data.listings[0].id).toBe(mockPublicListing.id);
    expect(json.data.listings[0].title).toBe("Fresh White Garri (50kg Bag)");
    expect(json.data.listings[0].pricePerUnit).toBe(42000);
    expect(json.data.listings[0].inventory.inStock).toBe(true);
    expect(json.data.listings[0].inventory.quantityAvailable).toBe(120);
    expect(json.data.pagination).toEqual({
      page: 1,
      limit: 12,
      totalCount: 1,
      totalPages: 1,
      hasNextPage: false,
      hasPrevPage: false,
    });
  });

  // 2. Empty marketplace results
  it("2. returns a successful empty result when no eligible listings exist", async () => {
    vi.mocked(marketplaceQueries.getMarketplaceListings).mockResolvedValue({
      listings: [],
      totalCount: 0,
      page: 1,
      limit: 12,
      totalPages: 0,
    });

    const req = new NextRequest("http://localhost:3000/api/v1/marketplace/listings?category=non-existent");
    const res = await getListingsHandler(req);
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json.success).toBe(true);
    expect(json.data.listings).toEqual([]);
    expect(json.data.pagination.totalCount).toBe(0);
    expect(json.data.pagination.totalPages).toBe(0);
  });

  // 3. Search filtering
  it("3. sanitizes and passes search query to marketplace queries", async () => {
    vi.mocked(marketplaceQueries.getMarketplaceListings).mockResolvedValue({
      listings: [mockPublicListing],
      totalCount: 1,
      page: 1,
      limit: 12,
      totalPages: 1,
    });

    // Special PostgREST delimiters like % and ; should be stripped
    const req = new NextRequest("http://localhost:3000/api/v1/marketplace/listings?search=white%20garri%25;");
    const res = await getListingsHandler(req);
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json.success).toBe(true);
    expect(marketplaceQueries.getMarketplaceListings).toHaveBeenCalledWith(
      expect.objectContaining({
        search: "white garri",
      })
    );
  });

  // 4. Category filtering
  it("4. validates and applies category slug filtering", async () => {
    vi.mocked(marketplaceQueries.getMarketplaceListings).mockResolvedValue({
      listings: [mockPublicListing],
      totalCount: 1,
      page: 1,
      limit: 12,
      totalPages: 1,
    });

    const req = new NextRequest("http://localhost:3000/api/v1/marketplace/listings?category=tubers-roots");
    const res = await getListingsHandler(req);

    expect(res.status).toBe(200);
    expect(marketplaceQueries.getMarketplaceListings).toHaveBeenCalledWith(
      expect.objectContaining({
        category: "tubers-roots",
      })
    );
  });

  // 5. State and LGA filtering where supported
  it("5. filters listings by state and LGA correctly", async () => {
    vi.mocked(marketplaceQueries.getMarketplaceListings).mockResolvedValue({
      listings: [mockPublicListing],
      totalCount: 1,
      page: 1,
      limit: 12,
      totalPages: 1,
    });

    const req = new NextRequest("http://localhost:3000/api/v1/marketplace/listings?state=Ogun&lga=Ijebu%20Ode");
    const res = await getListingsHandler(req);

    expect(res.status).toBe(200);
    expect(marketplaceQueries.getMarketplaceListings).toHaveBeenCalledWith(
      expect.objectContaining({
        state: "Ogun",
        lga: "Ijebu Ode",
      })
    );
  });

  // 6. Minimum and maximum price filtering
  it("6. validates and applies minPrice and maxPrice filtering, rejecting minPrice > maxPrice", async () => {
    vi.mocked(marketplaceQueries.getMarketplaceListings).mockResolvedValue({
      listings: [mockPublicListing],
      totalCount: 1,
      page: 1,
      limit: 12,
      totalPages: 1,
    });

    // Valid price range
    const validReq = new NextRequest("http://localhost:3000/api/v1/marketplace/listings?minPrice=10000&maxPrice=50000");
    const validRes = await getListingsHandler(validReq);
    expect(validRes.status).toBe(200);
    expect(marketplaceQueries.getMarketplaceListings).toHaveBeenCalledWith(
      expect.objectContaining({
        minPrice: 10000,
        maxPrice: 50000,
      })
    );

    // Invalid price range: minPrice > maxPrice
    const invalidReq = new NextRequest("http://localhost:3000/api/v1/marketplace/listings?minPrice=50000&maxPrice=10000");
    const invalidRes = await getListingsHandler(invalidReq);
    const invalidJson = await invalidRes.json();

    expect(invalidRes.status).toBe(422);
    expect(invalidJson.code).toBe("VALIDATION_ERROR");
    expect(invalidJson.details.minPrice).toBeDefined();
  });

  // 7. Sorting validation
  it("7. supports permitted sort orders and rejects unsupported sort values", async () => {
    vi.mocked(marketplaceQueries.getMarketplaceListings).mockResolvedValue({
      listings: [],
      totalCount: 0,
      page: 1,
      limit: 12,
      totalPages: 0,
    });

    // Valid sorts
    for (const sortOption of ["newest", "price_asc", "price_desc", "oldest"]) {
      const req = new NextRequest(`http://localhost:3000/api/v1/marketplace/listings?sort=${sortOption}`);
      const res = await getListingsHandler(req);
      expect(res.status).toBe(200);
      expect(marketplaceQueries.getMarketplaceListings).toHaveBeenCalledWith(
        expect.objectContaining({ sortBy: sortOption })
      );
    }

    // Invalid sort
    const badReq = new NextRequest("http://localhost:3000/api/v1/marketplace/listings?sort=random_hack");
    const badRes = await getListingsHandler(badReq);
    const badJson = await badRes.json();

    expect(badRes.status).toBe(422);
    expect(badJson.code).toBe("VALIDATION_ERROR");
    expect(badJson.details.sort).toBeDefined();
  });

  // 8. Pagination boundary validation
  it("8. enforces pagination boundaries (min page 1, min limit 1, max limit 50)", async () => {
    // Page 0 is invalid
    const badPageReq = new NextRequest("http://localhost:3000/api/v1/marketplace/listings?page=0");
    const badPageRes = await getListingsHandler(badPageReq);
    expect(badPageRes.status).toBe(422);

    // Limit 0 is invalid
    const badLimitReq = new NextRequest("http://localhost:3000/api/v1/marketplace/listings?limit=0");
    const badLimitRes = await getListingsHandler(badLimitReq);
    expect(badLimitRes.status).toBe(422);

    // Limit > 50 is invalid
    const excessLimitReq = new NextRequest("http://localhost:3000/api/v1/marketplace/listings?limit=100");
    const excessLimitRes = await getListingsHandler(excessLimitReq);
    expect(excessLimitRes.status).toBe(422);
  });

  // 9. Invalid query parameters
  it("9. rejects non-existent state or malformed values with HTTP 422", async () => {
    const req = new NextRequest("http://localhost:3000/api/v1/marketplace/listings?state=Atlantis");
    const res = await getListingsHandler(req);
    const json = await res.json();

    expect(res.status).toBe(422);
    expect(json.code).toBe("VALIDATION_ERROR");
    expect(json.details.state).toBeDefined();
  });

  // 10. Invalid listing identifiers
  it("10. rejects non-UUID listing ID with HTTP 422", async () => {
    const req = new NextRequest("http://localhost:3000/api/v1/marketplace/listings/not-a-uuid");
    const res = await getListingDetailHandler(req, {
      params: Promise.resolve({ id: "not-a-uuid" }),
    });
    const json = await res.json();

    expect(res.status).toBe(422);
    expect(json.code).toBe("VALIDATION_ERROR");
  });

  // 11. Missing listings
  it("11. returns HTTP 404 when listing does not exist", async () => {
    vi.mocked(marketplaceQueries.getMarketplaceListingById).mockResolvedValue(null);

    const nonExistentId = "00000000-0000-0000-0000-000000000000";
    const req = new NextRequest(`http://localhost:3000/api/v1/marketplace/listings/${nonExistentId}`);
    const res = await getListingDetailHandler(req, {
      params: Promise.resolve({ id: nonExistentId }),
    });
    const json = await res.json();

    expect(res.status).toBe(404);
    expect(json.code).toBe("NOT_FOUND");
    expect(json.error).toContain("Listing not found or is no longer publicly available.");
  });

  // 12. Exclusion of non-public or unavailable listings
  it("12. requires active status when retrieving listing detail", async () => {
    vi.mocked(marketplaceQueries.getMarketplaceListingById).mockResolvedValue(null);

    const listingId = "c1d2e3f4-5a6b-7c8d-9e0f-1a2b3c4d5e6f";
    const req = new NextRequest(`http://localhost:3000/api/v1/marketplace/listings/${listingId}`);
    const res = await getListingDetailHandler(req, {
      params: Promise.resolve({ id: listingId }),
    });

    expect(res.status).toBe(404);
    expect(marketplaceQueries.getMarketplaceListingById).toHaveBeenCalledWith(
      listingId,
      expect.objectContaining({ requireActive: true })
    );
  });

  // 13. Prevention of private seller information leaking into responses
  it("13. prevents private seller phone, email, and identity data from leaking into responses", async () => {
    vi.mocked(marketplaceQueries.getMarketplaceListings).mockResolvedValue({
      listings: [mockPublicListing],
      totalCount: 1,
      page: 1,
      limit: 12,
      totalPages: 1,
    });
    vi.mocked(marketplaceQueries.getMarketplaceListingById).mockResolvedValue(mockPublicListing);

    // List endpoint check
    const listReq = new NextRequest("http://localhost:3000/api/v1/marketplace/listings");
    const listRes = await getListingsHandler(listReq);
    const listJson = await listRes.json();
    const listSeller = listJson.data.listings[0].seller;

    expect(listSeller.phone).toBeUndefined();
    expect(listSeller.email).toBeUndefined();
    expect(listSeller.nin).toBeUndefined();
    expect(listSeller.bvn).toBeUndefined();
    expect(JSON.stringify(listJson)).not.toContain("+2348023456789");

    // Detail endpoint check
    const detailReq = new NextRequest(`http://localhost:3000/api/v1/marketplace/listings/${mockPublicListing.id}`);
    const detailRes = await getListingDetailHandler(detailReq, {
      params: Promise.resolve({ id: mockPublicListing.id }),
    });
    const detailJson = await detailRes.json();
    const detailSeller = detailJson.data.listing.seller;

    expect(detailSeller.phone).toBeUndefined();
    expect(detailSeller.email).toBeUndefined();
    expect(detailSeller.nin).toBeUndefined();
    expect(detailSeller.bvn).toBeUndefined();
    expect(JSON.stringify(detailJson)).not.toContain("+2348023456789");
  });

  // 14. Rate-limit behavior
  it("14. enforces rate limit of 60 req/min for listings endpoint", async () => {
    vi.mocked(marketplaceQueries.getMarketplaceListings).mockResolvedValue({
      listings: [],
      totalCount: 0,
      page: 1,
      limit: 12,
      totalPages: 0,
    });

    const headers = { "x-forwarded-for": "192.0.2.42" };

    // Fire 60 requests
    for (let i = 0; i < 60; i++) {
      const req = new NextRequest("http://localhost:3000/api/v1/marketplace/listings", { headers });
      const res = await getListingsHandler(req);
      expect(res.status).toBe(200);
    }

    // 61st request must trigger 429 RATE_LIMITED
    const blockedReq = new NextRequest("http://localhost:3000/api/v1/marketplace/listings", { headers });
    const blockedRes = await getListingsHandler(blockedReq);
    const blockedJson = await blockedRes.json();

    expect(blockedRes.status).toBe(429);
    expect(blockedJson.code).toBe("RATE_LIMITED");
    expect(blockedRes.headers.get("Retry-After")).toBeDefined();
  });

  // 15. Database errors returning safe responses
  it("15. catches database errors and returns safe HTTP 500 without leaking SQL or secrets", async () => {
    vi.mocked(marketplaceQueries.getMarketplaceListings).mockResolvedValue({
      listings: [],
      totalCount: 0,
      page: 1,
      limit: 12,
      totalPages: 0,
      error: "PostgreSQL connection refused: sensitive_internal_host:5432",
    });

    const req = new NextRequest("http://localhost:3000/api/v1/marketplace/listings");
    const res = await getListingsHandler(req);
    const json = await res.json();

    expect(res.status).toBe(500);
    expect(json.success).toBe(false);
    expect(json.code).toBe("DATABASE_ERROR");
    expect(json.error).toBe("Failed to retrieve marketplace listings. Please try again later.");
    expect(JSON.stringify(json)).not.toContain("sensitive_internal_host");
  });

  // 16. Correct authorization and public-access behavior
  it("16. allows unauthenticated public access without requiring Bearer token", async () => {
    vi.mocked(marketplaceQueries.getMarketplaceListings).mockResolvedValue({
      listings: [mockPublicListing],
      totalCount: 1,
      page: 1,
      limit: 12,
      totalPages: 1,
    });
    vi.mocked(marketplaceQueries.getMarketplaceListingById).mockResolvedValue(mockPublicListing);

    // Call without any Authorization header or cookies
    const listReq = new NextRequest("http://localhost:3000/api/v1/marketplace/listings");
    const listRes = await getListingsHandler(listReq);
    expect(listRes.status).toBe(200);

    const detailReq = new NextRequest(`http://localhost:3000/api/v1/marketplace/listings/${mockPublicListing.id}`);
    const detailRes = await getListingDetailHandler(detailReq, {
      params: Promise.resolve({ id: mockPublicListing.id }),
    });
    expect(detailRes.status).toBe(200);
  });
});
