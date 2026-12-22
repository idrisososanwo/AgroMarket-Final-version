/**
 * AgroMarket Mobile Marketplace Types
 * Strictly aligned with /api/v1/marketplace/listings and /api/v1/marketplace/listings/:id.
 */

export interface MarketplaceProductInfo {
  id: string;
  name: string;
  slug: string;
}

export interface MarketplaceCategoryInfo {
  id: string;
  name: string;
}

export interface MarketplaceInventoryInfo {
  quantityAvailable: number;
  quantityOnHand: number;
  inStock: boolean;
}

export interface MarketplaceSellerPublicInfo {
  id: string;
  fullName: string;
  isVerified: boolean;
}

export interface MarketplaceFarmInfo {
  name: string;
}

export interface MarketplaceListingSummary {
  id: string;
  title: string;
  description: string | null;
  pricePerUnit: number;
  currency: string;
  unit: string;
  minimumOrderQuantity: number;
  state: string;
  lga: string;
  status: string;
  isVerified: boolean;
  createdAt: string;
  updatedAt: string;
  imageUrl: string | null;
  product: MarketplaceProductInfo;
  category: MarketplaceCategoryInfo;
  inventory: MarketplaceInventoryInfo;
  seller: MarketplaceSellerPublicInfo;
  farm: MarketplaceFarmInfo | null;
}

export interface MarketplaceListingDetail extends MarketplaceListingSummary {
  pickupAddress: string | null;
  images: string[];
}

export type MarketplaceSortOption = 'newest' | 'oldest' | 'price_asc' | 'price_desc';

export interface MarketplaceFilterParams {
  page?: number;
  limit?: number;
  search?: string;
  category?: string;
  state?: string;
  lga?: string;
  minPrice?: number;
  maxPrice?: number;
  sort?: MarketplaceSortOption;
}

export interface MarketplacePagination {
  page: number;
  limit: number;
  totalCount: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

export interface PaginatedMarketplaceResponse {
  listings: MarketplaceListingSummary[];
  pagination: MarketplacePagination;
}
