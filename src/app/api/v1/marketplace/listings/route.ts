import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getMarketplaceListings } from "@/features/marketplace/queries";
import { NIGERIAN_STATES } from "@/features/marketplace/constants";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { handleApiError } from "@/lib/auth/api-auth";
import { MarketplaceListing } from "@/features/marketplace/types";

export const dynamic = "force-dynamic";

/**
 * Validation schema for marketplace listings query parameters.
 */
const querySchema = z
  .object({
    page: z.coerce
      .number({ invalid_type_error: "Page must be a valid number" })
      .int("Page must be an integer")
      .min(1, "Page must be at least 1")
      .default(1),
    limit: z.coerce
      .number({ invalid_type_error: "Limit must be a valid number" })
      .int("Limit must be an integer")
      .min(1, "Limit must be at least 1")
      .max(50, "Limit cannot exceed 50 items per page")
      .default(12),
    search: z
      .string()
      .trim()
      .max(100, "Search query cannot exceed 100 characters")
      .optional(),
    category: z
      .string()
      .trim()
      .max(100, "Category slug cannot exceed 100 characters")
      .regex(/^[a-z0-9-_]+$/i, "Category must be a valid slug")
      .optional(),
    state: z
      .string()
      .trim()
      .refine((val) => val === "all" || (NIGERIAN_STATES as readonly string[]).includes(val), {
        message: "Please provide a valid Nigerian state",
      })
      .optional(),
    lga: z
      .string()
      .trim()
      .max(100, "LGA name cannot exceed 100 characters")
      .optional(),
    minPrice: z.coerce
      .number({ invalid_type_error: "minPrice must be a valid number" })
      .nonnegative("minPrice must be greater than or equal to 0")
      .max(100_000_000, "minPrice exceeds allowable maximum")
      .optional(),
    maxPrice: z.coerce
      .number({ invalid_type_error: "maxPrice must be a valid number" })
      .positive("maxPrice must be greater than 0")
      .max(100_000_000, "maxPrice exceeds allowable maximum")
      .optional(),
    sort: z
      .enum(["newest", "price_asc", "price_desc", "oldest"], {
        errorMap: () => ({ message: "sort must be one of: newest, price_asc, price_desc, oldest" }),
      })
      .default("newest"),
  })
  .refine(
    (data) => {
      if (data.minPrice !== undefined && data.maxPrice !== undefined) {
        return data.minPrice <= data.maxPrice;
      }
      return true;
    },
    {
      message: "minPrice cannot be greater than maxPrice",
      path: ["minPrice"],
    }
  );

/**
 * Sanitizes search terms by stripping PostgREST filter delimiters
 * while preserving alphanumeric keywords and spaces.
 */
function sanitizeSearchTerm(term?: string): string | undefined {
  if (!term) return undefined;
  const sanitized = term.replace(/[%&"()*,;<>?[\\\]^`{|}]/g, " ").trim();
  return sanitized.length > 0 ? sanitized : undefined;
}

/**
 * Maps database listing row to public-safe API summary schema.
 * Strictly excludes seller phone, email, and private identification records.
 */
function mapToPublicListingSummary(item: MarketplaceListing) {
  return {
    id: item.id,
    title: item.title,
    description: item.description,
    pricePerUnit: item.pricePerUnit,
    currency: item.currency,
    unit: item.unit,
    minimumOrderQuantity: item.minimumOrderQuantity,
    state: item.state,
    lga: item.lga,
    status: item.status,
    isVerified: item.isVerified,
    createdAt: item.createdAt,
    updatedAt: item.updatedAt,
    imageUrl: item.imageUrl,
    product: {
      id: item.productId,
      name: item.productName,
      slug: item.productSlug,
    },
    category: {
      id: item.categoryId,
      name: item.categoryName,
    },
    inventory: {
      quantityAvailable: item.quantityAvailable,
      quantityOnHand: item.quantityOnHand,
      inStock: item.quantityAvailable > 0,
    },
    seller: {
      id: item.sellerId,
      fullName: item.sellerName,
      isVerified: item.sellerVerified,
    },
    farm: item.farmName
      ? {
          name: item.farmName,
        }
      : null,
  };
}

/**
 * GET /api/v1/marketplace/listings
 * Retrieves public, active marketplace produce listings with pagination and filtering.
 */
export async function GET(req: NextRequest) {
  try {
    // 1. Rate Limiting: 60 requests per minute per client IP
    const clientIp = getClientIp(req);
    const rateLimit = checkRateLimit(`marketplace-listings:${clientIp}`, 60, 60000);

    if (!rateLimit.success) {
      return NextResponse.json(
        {
          success: false,
          error: "Too many marketplace requests. Please wait a moment before trying again.",
          code: "RATE_LIMITED",
        },
        {
          status: 429,
          headers: {
            "Retry-After": Math.ceil(rateLimit.resetMs / 1000).toString(),
            "Cache-Control": "no-store",
          },
        }
      );
    }

    // 2. Parse & Validate Query Parameters
    const searchParams = req.nextUrl.searchParams;
    const rawParams = {
      page: searchParams.get("page") || undefined,
      limit: searchParams.get("limit") || undefined,
      search: searchParams.get("search") || undefined,
      category: searchParams.get("category") || undefined,
      state: searchParams.get("state") || undefined,
      lga: searchParams.get("lga") || undefined,
      minPrice: searchParams.get("minPrice") || undefined,
      maxPrice: searchParams.get("maxPrice") || undefined,
      sort: searchParams.get("sort") || undefined,
    };

    const parsed = querySchema.safeParse(rawParams);
    if (!parsed.success) {
      return handleApiError(parsed.error);
    }

    const { page, limit, search, category, state, lga, minPrice, maxPrice, sort } = parsed.data;

    // 3. Execute Parametrized Database Query
    const result = await getMarketplaceListings({
      page,
      limit,
      search: sanitizeSearchTerm(search),
      category: category && category !== "all" ? category : undefined,
      state: state && state !== "all" ? state : undefined,
      lga: lga && lga !== "all" ? lga : undefined,
      minPrice,
      maxPrice,
      sortBy: sort,
    });

    if (result.error) {
      console.error("Database query failed in /api/v1/marketplace/listings:", result.error);
      return NextResponse.json(
        {
          success: false,
          error: "Failed to retrieve marketplace listings. Please try again later.",
          code: "DATABASE_ERROR",
        },
        {
          status: 500,
          headers: { "Cache-Control": "no-store" },
        }
      );
    }

    // 4. Return Formatted Public Listings
    const formattedListings = (result.listings || []).map(mapToPublicListingSummary);

    return NextResponse.json(
      {
        success: true,
        data: {
          listings: formattedListings,
          pagination: {
            page: result.page,
            limit: result.limit,
            totalCount: result.totalCount,
            totalPages: result.totalPages,
            hasNextPage: result.page < result.totalPages,
            hasPrevPage: result.page > 1,
          },
        },
      },
      {
        status: 200,
        headers: { "Cache-Control": "no-cache" },
      }
    );
  } catch (error) {
    return handleApiError(error);
  }
}
