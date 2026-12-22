import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Modal,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { ErrorMessage } from '@/components/ui/ErrorMessage';
import { LoadingIndicator } from '@/components/ui/LoadingIndicator';
import { MARKETPLACE_CATEGORIES, formatNGN } from '@/constants/categories';
import { Colors } from '@/constants/colors';
import { NIGERIAN_STATES } from '@/constants/states';
import {
  getMarketplaceFilterKey,
  mergePaginatedListings,
} from '@/features/marketplace/utils/listingState';
import { marketplaceService } from '@/features/marketplace/services/marketplaceService';
import { ApiError } from '@/types/api';
import {
  MarketplaceFilterParams,
  MarketplaceListingSummary,
  MarketplaceSortOption,
} from '@/types/marketplace';

const PAGE_LIMIT = 12;
const SEARCH_DEBOUNCE_MS = 350;

const SORT_OPTIONS: readonly { value: MarketplaceSortOption; label: string }[] = [
  { value: 'newest', label: 'Newest' },
  { value: 'price_asc', label: 'Price: Low to High' },
  { value: 'price_desc', label: 'Price: High to Low' },
  { value: 'oldest', label: 'Oldest' },
];

export default function MarketplaceScreen() {
  const router = useRouter();

  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchInput, setSearchInput] = useState<string>('');
  const [debouncedSearch, setDebouncedSearch] = useState<string>('');
  const [selectedState, setSelectedState] = useState<string>('all');
  const [minPriceText, setMinPriceText] = useState<string>('');
  const [maxPriceText, setMaxPriceText] = useState<string>('');
  const [appliedMinPrice, setAppliedMinPrice] = useState<number | undefined>(undefined);
  const [appliedMaxPrice, setAppliedMaxPrice] = useState<number | undefined>(undefined);
  const [sortBy, setSortBy] = useState<MarketplaceSortOption>('newest');
  const [priceFilterError, setPriceFilterError] = useState<string | null>(null);

  const [showFiltersModal, setShowFiltersModal] = useState<boolean>(false);

  const [listings, setListings] = useState<MarketplaceListingSummary[]>([]);
  const [page, setPage] = useState<number>(1);
  const [hasNextPage, setHasNextPage] = useState<boolean>(false);
  const [totalCount, setTotalCount] = useState<number>(0);

  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [isLoadingMore, setIsLoadingMore] = useState<boolean>(false);
  const [loadedFilterKey, setLoadedFilterKey] = useState<string>('');
  const [error, setError] = useState<{ message: string; code?: string } | null>(null);

  const requestCounterRef = useRef<number>(0);

  const activeFilterKey = getMarketplaceFilterKey({
    search: debouncedSearch,
    category: selectedCategory,
    state: selectedState,
    minPrice: appliedMinPrice,
    maxPrice: appliedMaxPrice,
    sort: sortBy,
  });
  const isFilterLoading = loadedFilterKey !== activeFilterKey;

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
    }, SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const fetchListings = useCallback(
    async (targetPage: number, mode: 'initial' | 'refresh' | 'more') => {
      const requestId = ++requestCounterRef.current;

      if (mode === 'initial') setIsLoading(true);
      if (mode === 'refresh') setIsRefreshing(true);
      if (mode === 'more') setIsLoadingMore(true);

      if (mode !== 'more') {
        setError(null);
      }

      const filters: MarketplaceFilterParams = {
        page: targetPage,
        limit: PAGE_LIMIT,
        search: debouncedSearch || undefined,
        category: selectedCategory !== 'all' ? selectedCategory : undefined,
        state: selectedState !== 'all' ? selectedState : undefined,
        minPrice: appliedMinPrice,
        maxPrice: appliedMaxPrice,
        sort: sortBy,
      };

      try {
        const result = await marketplaceService.getListings(filters);

        if (requestId !== requestCounterRef.current) return;

        setListings((prev) =>
          mergePaginatedListings(prev, result.listings, targetPage)
        );
        setPage(result.pagination.page);
        setHasNextPage(result.pagination.hasNextPage);
        setTotalCount(result.pagination.totalCount);
        setLoadedFilterKey(activeFilterKey);
      } catch (err: unknown) {
        if (requestId !== requestCounterRef.current) return;

        if (err instanceof ApiError) {
          setError({ message: err.message, code: err.code });
        } else if (err instanceof Error) {
          setError({ message: err.message });
        } else {
          setError({ message: 'Unable to load marketplace listings. Please try again.' });
        }
      } finally {
        if (requestId === requestCounterRef.current) {
          setIsLoading(false);
          setIsRefreshing(false);
          setIsLoadingMore(false);
          setLoadedFilterKey(activeFilterKey);
        }
      }
    },
    [
      activeFilterKey,
      debouncedSearch,
      selectedCategory,
      selectedState,
      appliedMinPrice,
      appliedMaxPrice,
      sortBy,
    ]
  );

  useEffect(() => {
    let cancelled = false;
    const requestId = ++requestCounterRef.current;

    const filters: MarketplaceFilterParams = {
      page: 1,
      limit: PAGE_LIMIT,
      search: debouncedSearch || undefined,
      category: selectedCategory !== 'all' ? selectedCategory : undefined,
      state: selectedState !== 'all' ? selectedState : undefined,
      minPrice: appliedMinPrice,
      maxPrice: appliedMaxPrice,
      sort: sortBy,
    };

    async function loadInitial() {
      try {
        const result = await marketplaceService.getListings(filters);
        if (cancelled || requestId !== requestCounterRef.current) return;

        setListings((prev) => mergePaginatedListings(prev, result.listings, 1));
        setPage(result.pagination.page);
        setHasNextPage(result.pagination.hasNextPage);
        setTotalCount(result.pagination.totalCount);
        setError(null);
      } catch (err: unknown) {
        if (cancelled || requestId !== requestCounterRef.current) return;

        if (err instanceof ApiError) {
          setError({ message: err.message, code: err.code });
        } else if (err instanceof Error) {
          setError({ message: err.message });
        } else {
          setError({ message: 'Unable to load marketplace listings. Please try again.' });
        }
      } finally {
        if (!cancelled && requestId === requestCounterRef.current) {
          setIsLoading(false);
          setIsRefreshing(false);
          setIsLoadingMore(false);
          setLoadedFilterKey(activeFilterKey);
        }
      }
    }

    void loadInitial();
    return () => {
      cancelled = true;
    };
  }, [
    activeFilterKey,
    debouncedSearch,
    selectedCategory,
    selectedState,
    appliedMinPrice,
    appliedMaxPrice,
    sortBy,
  ]);

  const handleRefresh = () => {
    fetchListings(1, 'refresh');
  };

  const handleLoadMore = () => {
    if (!isLoading && !isFilterLoading && !isRefreshing && !isLoadingMore && hasNextPage) {
      fetchListings(page + 1, 'more');
    }
  };

  const handleApplyFilters = () => {
    setPriceFilterError(null);
    const parsedMin = minPriceText.trim() ? Number(minPriceText.trim()) : undefined;
    const parsedMax = maxPriceText.trim() ? Number(maxPriceText.trim()) : undefined;

    if (parsedMin !== undefined && (Number.isNaN(parsedMin) || parsedMin < 0)) {
      setPriceFilterError('Minimum price must be a valid non-negative number.');
      return;
    }
    if (parsedMax !== undefined && (Number.isNaN(parsedMax) || parsedMax <= 0)) {
      setPriceFilterError('Maximum price must be a positive number.');
      return;
    }
    if (parsedMin !== undefined && parsedMax !== undefined && parsedMin > parsedMax) {
      setPriceFilterError('Minimum price cannot exceed maximum price.');
      return;
    }

    setAppliedMinPrice(parsedMin);
    setAppliedMaxPrice(parsedMax);
    setShowFiltersModal(false);
  };

  const handleResetFilters = () => {
    setSearchInput('');
    setDebouncedSearch('');
    setSelectedCategory('all');
    setSelectedState('all');
    setMinPriceText('');
    setMaxPriceText('');
    setAppliedMinPrice(undefined);
    setAppliedMaxPrice(undefined);
    setSortBy('newest');
    setPriceFilterError(null);
    setShowFiltersModal(false);
  };

  const hasActiveFilters =
    Boolean(debouncedSearch) ||
    selectedCategory !== 'all' ||
    selectedState !== 'all' ||
    appliedMinPrice !== undefined ||
    appliedMaxPrice !== undefined ||
    sortBy !== 'newest';

  const activeFilterCount =
    (selectedState !== 'all' ? 1 : 0) +
    (appliedMinPrice !== undefined || appliedMaxPrice !== undefined ? 1 : 0) +
    (sortBy !== 'newest' ? 1 : 0);

  const renderListingCard = ({ item }: { item: MarketplaceListingSummary }) => {
    const inStock = item.inventory?.inStock ?? false;

    return (
      <TouchableOpacity
        activeOpacity={0.85}
        onPress={() => router.push(`/(app)/listing/${item.id}`)}
      >
        <Card style={styles.listingCard}>
          <View style={styles.cardRow}>
            {item.imageUrl ? (
              <Image
                source={{ uri: item.imageUrl }}
                style={styles.thumbnail}
                contentFit="cover"
                transition={200}
              />
            ) : (
              <View style={styles.thumbnailPlaceholder}>
                <Text style={styles.placeholderIcon}>🌾</Text>
              </View>
            )}

            <View style={styles.cardBody}>
              <View style={styles.cardTopRow}>
                <Text style={styles.categoryLabel} numberOfLines={1}>
                  {item.category?.name || 'Produce'}
                </Text>
                <Badge
                  label={inStock ? 'In Stock' : 'Out of Stock'}
                  backgroundColor={inStock ? Colors.primary[100] : Colors.status.warningBg}
                  textColor={inStock ? Colors.primary[800] : Colors.accent.earth}
                />
              </View>

              <Text style={styles.listingTitle} numberOfLines={2}>
                {item.title}
              </Text>

              {item.product?.name ? (
                <Text style={styles.productName} numberOfLines={1}>
                  {item.product.name}
                </Text>
              ) : null}

              <Text style={styles.priceText}>
                {formatNGN(item.pricePerUnit)}{' '}
                <Text style={styles.unitText}>/ {item.unit}</Text>
              </Text>

              <View style={styles.metaRow}>
                <Text style={styles.metaText} numberOfLines={1}>
                  📍 {item.lga ? `${item.lga}, ` : ''}
                  {item.state}
                </Text>
                <Text style={styles.metaText}>
                  MOQ: {item.minimumOrderQuantity}
                </Text>
              </View>

              <View style={styles.sellerRow}>
                <Text style={styles.sellerText} numberOfLines={1}>
                  {item.farm?.name || item.seller?.fullName || 'Verified Seller'}
                </Text>
                {item.seller?.isVerified ? (
                  <Text style={styles.verifiedTag}>✓ Verified</Text>
                ) : null}
              </View>
            </View>
          </View>
        </Card>
      </TouchableOpacity>
    );
  };

  const renderHeader = () => (
    <View style={styles.headerWrapper}>
      {/* Search Bar + Filter Button */}
      <View style={styles.searchRow}>
        <View style={styles.searchContainer}>
          <Text style={styles.searchIcon}>🔍</Text>
          <TextInput
            style={styles.searchInput}
            placeholder="Search maize, yam, garri, tomatoes..."
            placeholderTextColor={Colors.neutral.subtle}
            value={searchInput}
            onChangeText={setSearchInput}
            returnKeyType="search"
          />
          {searchInput ? (
            <TouchableOpacity onPress={() => setSearchInput('')} accessibilityLabel="Clear search">
              <Text style={styles.clearIcon}>✕</Text>
            </TouchableOpacity>
          ) : null}
        </View>

        <TouchableOpacity
          style={[
            styles.filterButton,
            activeFilterCount > 0 && styles.filterButtonActive,
          ]}
          onPress={() => setShowFiltersModal(true)}
        >
          <Text
            style={[
              styles.filterButtonText,
              activeFilterCount > 0 && styles.filterButtonTextActive,
            ]}
          >
            Filters{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Canonical Category Pills */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.categoriesScroll}
        contentContainerStyle={styles.categoriesContent}
      >
        {MARKETPLACE_CATEGORIES.map((cat) => {
          const isSelected = selectedCategory === cat.slug;
          return (
            <TouchableOpacity
              key={cat.slug}
              style={[styles.categoryPill, isSelected && styles.categoryPillActive]}
              onPress={() => setSelectedCategory(cat.slug)}
            >
              <Text style={styles.catIcon}>{cat.icon}</Text>
              <Text style={[styles.catText, isSelected && styles.catTextActive]}>
                {cat.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {/* Results Summary / Filter Loading */}
      {isFilterLoading && !isLoading ? (
        <View style={styles.filterLoadingRow}>
          <ActivityIndicator size="small" color={Colors.primary[700]} />
          <Text style={styles.filterLoadingText}>Updating listings...</Text>
        </View>
      ) : !isLoading && !error ? (
        <View style={styles.summaryRow}>
          <Text style={styles.summaryText}>
            {totalCount} {totalCount === 1 ? 'listing' : 'listings'} available
            {selectedState !== 'all' ? ` in ${selectedState}` : ''}
          </Text>
          {hasActiveFilters ? (
            <TouchableOpacity onPress={handleResetFilters}>
              <Text style={styles.resetLink}>Reset</Text>
            </TouchableOpacity>
          ) : null}
        </View>
      ) : null}

      {error && listings.length > 0 ? (
        <View style={styles.inlineErrorWrapper}>
          <ErrorMessage message={error.message} code={error.code} />
          <Button
            title="Retry"
            variant="outline"
            size="sm"
            onPress={() => fetchListings(1, 'initial')}
          />
        </View>
      ) : null}
    </View>
  );

  const renderEmptyOrError = () => {
    if (isLoading || isFilterLoading) {
      return <LoadingIndicator message="Loading produce listings..." />;
    }

    if (error) {
      return (
        <Card style={styles.stateCard}>
          <ErrorMessage message={error.message} code={error.code} />
          <Button
            title="Retry"
            variant="primary"
            onPress={() => fetchListings(1, 'initial')}
          />
        </Card>
      );
    }

    return (
      <Card style={styles.stateCard}>
        <Text style={styles.emptyIcon}>🌱</Text>
        <Text style={styles.emptyTitle}>
          {hasActiveFilters ? 'No matching listings found' : 'No active listings yet'}
        </Text>
        <Text style={styles.emptyBody}>
          {hasActiveFilters
            ? 'Try adjusting your search keywords, state, category, or price range.'
            : 'Active farmer produce listings will appear here as soon as they are published.'}
        </Text>
        {hasActiveFilters ? (
          <Button title="Clear Filters" variant="outline" onPress={handleResetFilters} />
        ) : (
          <Button title="Refresh" variant="outline" onPress={handleRefresh} />
        )}
      </Card>
    );
  };

  const renderFooter = () => {
    if (isLoadingMore) {
      return (
        <View style={styles.footerLoader}>
          <ActivityIndicator size="small" color={Colors.primary[700]} />
          <Text style={styles.footerText}>Loading more listings...</Text>
        </View>
      );
    }

    if (hasNextPage && listings.length > 0) {
      return (
        <View style={styles.footerButton}>
          <Button title="Load More Listings" variant="outline" onPress={handleLoadMore} />
        </View>
      );
    }

    return null;
  };

  return (
    <View style={styles.screen}>
      <FlatList
        data={listings}
        keyExtractor={(item) => item.id}
        renderItem={renderListingCard}
        ListHeaderComponent={renderHeader}
        ListEmptyComponent={renderEmptyOrError}
        ListFooterComponent={renderFooter}
        onEndReached={handleLoadMore}
        onEndReachedThreshold={0.4}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={handleRefresh}
            colors={[Colors.primary[700]]}
            tintColor={Colors.primary[700]}
          />
        }
      />

      {/* State, Price & Sort Filter Modal */}
      <Modal
        visible={showFiltersModal}
        animationType="slide"
        transparent
        onRequestClose={() => setShowFiltersModal(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Filter & Sort Produce</Text>
              <TouchableOpacity onPress={() => setShowFiltersModal(false)}>
                <Text style={styles.modalClose}>✕</Text>
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              {/* Sort Options */}
              <Text style={styles.filterSectionLabel}>Sort By</Text>
              <View style={styles.chipWrap}>
                {SORT_OPTIONS.map((opt) => {
                  const active = sortBy === opt.value;
                  return (
                    <TouchableOpacity
                      key={opt.value}
                      style={[styles.choiceChip, active && styles.choiceChipActive]}
                      onPress={() => setSortBy(opt.value)}
                    >
                      <Text style={[styles.choiceChipText, active && styles.choiceChipTextActive]}>
                        {opt.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              {/* Price Range */}
              <Text style={styles.filterSectionLabel}>Price Range (NGN)</Text>
              <View style={styles.priceRow}>
                <TextInput
                  style={styles.priceInput}
                  placeholder="Min (₦)"
                  placeholderTextColor={Colors.neutral.subtle}
                  keyboardType="numeric"
                  value={minPriceText}
                  onChangeText={setMinPriceText}
                />
                <Text style={styles.priceDash}>—</Text>
                <TextInput
                  style={styles.priceInput}
                  placeholder="Max (₦)"
                  placeholderTextColor={Colors.neutral.subtle}
                  keyboardType="numeric"
                  value={maxPriceText}
                  onChangeText={setMaxPriceText}
                />
              </View>
              {priceFilterError ? (
                <Text style={styles.priceErrorText}>{priceFilterError}</Text>
              ) : null}

              {/* Nigerian State */}
              <Text style={styles.filterSectionLabel}>State</Text>
              <View style={styles.chipWrap}>
                <TouchableOpacity
                  style={[styles.choiceChip, selectedState === 'all' && styles.choiceChipActive]}
                  onPress={() => setSelectedState('all')}
                >
                  <Text
                    style={[
                      styles.choiceChipText,
                      selectedState === 'all' && styles.choiceChipTextActive,
                    ]}
                  >
                    All States
                  </Text>
                </TouchableOpacity>
                {NIGERIAN_STATES.map((st) => {
                  const active = selectedState === st;
                  return (
                    <TouchableOpacity
                      key={st}
                      style={[styles.choiceChip, active && styles.choiceChipActive]}
                      onPress={() => setSelectedState(st)}
                    >
                      <Text style={[styles.choiceChipText, active && styles.choiceChipTextActive]}>
                        {st}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </ScrollView>

            <View style={styles.modalActions}>
              <Button
                title="Reset"
                variant="outline"
                onPress={handleResetFilters}
                style={styles.modalActionBtn}
              />
              <Button
                title="Apply Filters"
                variant="primary"
                onPress={handleApplyFilters}
                style={styles.modalActionBtn}
              />
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: Colors.neutral.surface,
  },
  listContent: {
    padding: 16,
    paddingBottom: 32,
    flexGrow: 1,
  },
  headerWrapper: {
    marginBottom: 8,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 12,
  },
  searchContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.neutral.white,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: Colors.neutral.border,
    paddingHorizontal: 12,
    height: 46,
  },
  searchIcon: {
    fontSize: 15,
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: Colors.neutral.text,
  },
  clearIcon: {
    fontSize: 14,
    color: Colors.neutral.muted,
    padding: 4,
  },
  filterButton: {
    height: 46,
    paddingHorizontal: 14,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: Colors.neutral.border,
    backgroundColor: Colors.neutral.white,
    justifyContent: 'center',
    alignItems: 'center',
  },
  filterButtonActive: {
    borderColor: Colors.primary[700],
    backgroundColor: Colors.primary[50],
  },
  filterButtonText: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.neutral.charcoal,
  },
  filterButtonTextActive: {
    color: Colors.primary[800],
  },
  categoriesScroll: {
    marginBottom: 12,
  },
  categoriesContent: {
    paddingRight: 8,
  },
  categoryPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.neutral.white,
    borderWidth: 1.5,
    borderColor: Colors.neutral.border,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    marginRight: 8,
    gap: 6,
  },
  categoryPillActive: {
    backgroundColor: Colors.primary[700],
    borderColor: Colors.primary[700],
  },
  catIcon: {
    fontSize: 14,
  },
  catText: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.neutral.charcoal,
  },
  catTextActive: {
    color: Colors.neutral.white,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  filterLoadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  filterLoadingText: {
    fontSize: 13,
    color: Colors.primary[700],
    fontWeight: '600',
  },
  summaryText: {
    fontSize: 13,
    color: Colors.neutral.muted,
    fontWeight: '500',
  },
  resetLink: {
    fontSize: 13,
    color: Colors.primary[700],
    fontWeight: '700',
  },
  inlineErrorWrapper: {
    marginBottom: 12,
  },
  listingCard: {
    marginBottom: 12,
    padding: 12,
  },
  cardRow: {
    flexDirection: 'row',
    gap: 12,
  },
  thumbnail: {
    width: 96,
    height: 112,
    borderRadius: 10,
    backgroundColor: Colors.neutral.borderLight,
  },
  thumbnailPlaceholder: {
    width: 96,
    height: 112,
    borderRadius: 10,
    backgroundColor: Colors.primary[50],
    alignItems: 'center',
    justifyContent: 'center',
  },
  placeholderIcon: {
    fontSize: 30,
  },
  cardBody: {
    flex: 1,
    justifyContent: 'space-between',
  },
  cardTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
  },
  categoryLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.primary[700],
    textTransform: 'uppercase',
    flex: 1,
  },
  listingTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.neutral.text,
    lineHeight: 20,
  },
  productName: {
    fontSize: 12,
    color: Colors.neutral.muted,
    marginTop: 2,
  },
  priceText: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.primary[800],
    marginTop: 4,
  },
  unitText: {
    fontSize: 12,
    fontWeight: '500',
    color: Colors.neutral.muted,
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 6,
    gap: 8,
  },
  metaText: {
    fontSize: 12,
    color: Colors.neutral.textSecondary,
    flexShrink: 1,
  },
  sellerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 6,
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: Colors.neutral.borderLight,
  },
  sellerText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.neutral.charcoal,
    flex: 1,
  },
  verifiedTag: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.primary[700],
    marginLeft: 6,
  },
  stateCard: {
    alignItems: 'center',
    padding: 24,
    marginTop: 16,
  },
  emptyIcon: {
    fontSize: 36,
    marginBottom: 10,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.neutral.text,
    marginBottom: 6,
    textAlign: 'center',
  },
  emptyBody: {
    fontSize: 13,
    color: Colors.neutral.muted,
    textAlign: 'center',
    lineHeight: 19,
    marginBottom: 16,
  },
  footerLoader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    gap: 8,
  },
  footerText: {
    fontSize: 13,
    color: Colors.neutral.muted,
  },
  footerButton: {
    marginTop: 4,
    marginBottom: 12,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: Colors.neutral.white,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    maxHeight: '82%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.neutral.text,
  },
  modalClose: {
    fontSize: 18,
    color: Colors.neutral.muted,
    padding: 4,
  },
  filterSectionLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.neutral.charcoal,
    marginTop: 12,
    marginBottom: 8,
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  choiceChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.neutral.border,
    backgroundColor: Colors.neutral.surface,
  },
  choiceChipActive: {
    backgroundColor: Colors.primary[700],
    borderColor: Colors.primary[700],
  },
  choiceChipText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.neutral.charcoal,
  },
  choiceChipTextActive: {
    color: Colors.neutral.white,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  priceInput: {
    flex: 1,
    height: 42,
    borderWidth: 1.5,
    borderColor: Colors.neutral.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    fontSize: 14,
    color: Colors.neutral.text,
    backgroundColor: Colors.neutral.white,
  },
  priceDash: {
    fontSize: 16,
    color: Colors.neutral.muted,
  },
  priceErrorText: {
    fontSize: 12,
    color: Colors.status.error,
    marginTop: 6,
  },
  modalActions: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 18,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: Colors.neutral.borderLight,
  },
  modalActionBtn: {
    flex: 1,
  },
});
