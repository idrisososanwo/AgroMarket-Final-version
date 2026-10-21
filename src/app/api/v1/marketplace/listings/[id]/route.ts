import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getMarketplaceListingById } from "@/features/marketplace/queries";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { handleApiError } from "@/lib/auth/api-auth";
import { NotFoundError } from "@/lib/errors/app-error";
import { MarketplaceListing } from "@/features/marketplace/types";

export const dynamic = "force-dynamic";

/**
 * UUID parameter validation schema.
 */
const paramsSchema = z.object({
  id: z.string().uuid("Invalid listing ID. Must be a valid UUID format."),
});

/**
 * Maps database listing detail to public-safe API schema.
 * Strictly strips private seller personal data (phone, email, identity documents).
 */
function mapToPublicListingDetail(item: MarketplaceListing) {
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
    pickupAddress: item.pickupAddress,
    status: item.status,
    isVerified: item.isVerified,
    createdAt: item.createdAt,
    updatedAt: item.updatedAt,
    imageUrl: item.imageUrl,
    images: item.images && item.images.length > 0 ? item.images : item.imageUrl ? [item.imageUrl] : [],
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
 * GET /api/v1/marketplace/listings/:id
 * Retrieves public, verified/active marketplace listing detail by UUID.
 */
export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    // 1. Rate Limiting: 120 requests per minute per IP
    const clientIp = getClientIp(req);
    const rateLimit = checkRateLimit(`marketplace-detail:${clientIp}`, 120, 60000);

    if (!rateLimit.success) {
      return NextResponse.json(
        {
          success: false,
          error: "Too many requests for listing details. Please slow down.",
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

    // 2. Validate URL Parameters
    const rawParams = await context.params;
    const parsedParams = paramsSchema.safeParse(rawParams);

    if (!parsedParams.success) {
      return handleApiError(parsedParams.error);
    }

    const { id: listingId } = parsedParams.data;

    // 3. Fetch Listing with Active Status Requirement
    const listing = await getMarketplaceListingById(listingId, { requireActive: true });

    if (!listing) {
      throw new NotFoundError("Listing not found or is no longer publicly available.");
    }

    // 4. Return Safe Public Detail
    const safeDetail = mapToPublicListingDetail(listing);

    return NextResponse.json(
      {
        success: true,
        data: {
          listing: safeDetail,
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
