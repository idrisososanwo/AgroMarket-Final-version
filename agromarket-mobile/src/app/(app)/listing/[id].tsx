import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Dimensions,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Image } from 'expo-image';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { ErrorMessage } from '@/components/ui/ErrorMessage';
import { LoadingIndicator } from '@/components/ui/LoadingIndicator';
import { formatNGN } from '@/constants/categories';
import { Colors } from '@/constants/colors';
import { isListingDetailStale } from '@/features/marketplace/utils/listingState';
import { marketplaceService } from '@/features/marketplace/services/marketplaceService';
import { ApiError } from '@/types/api';
import { MarketplaceListingDetail } from '@/types/marketplace';

const SCREEN_WIDTH = Dimensions.get('window').width;

export default function ListingDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();

  const [listing, setListing] = useState<MarketplaceListingDetail | null>(null);
  const [resolvedId, setResolvedId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<{ message: string; code?: string } | null>(null);
  const requestCounterRef = useRef<number>(0);

  const isStale = isListingDetailStale(listing, id, resolvedId);

  const loadListing = useCallback(async () => {
    const requestId = ++requestCounterRef.current;

    if (!id || typeof id !== 'string') {
      setListing(null);
      setResolvedId(null);
      setError({ message: 'Invalid listing identifier.', code: 'INVALID_ID' });
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const detail = await marketplaceService.getListingById(id);
      if (requestId !== requestCounterRef.current) return;
      setListing(detail);
      setResolvedId(id);
    } catch (err: unknown) {
      if (requestId !== requestCounterRef.current) return;
      setListing(null);
      setResolvedId(id);
      if (err instanceof ApiError) {
        setError({ message: err.message, code: err.code });
      } else if (err instanceof Error) {
        setError({ message: err.message });
      } else {
        setError({ message: 'Failed to load listing details.' });
      }
    } finally {
      if (requestId === requestCounterRef.current) {
        setIsLoading(false);
      }
    }
  }, [id]);

  useEffect(() => {
    let cancelled = false;
    const requestId = ++requestCounterRef.current;

    async function fetchInitial() {
      if (!id || typeof id !== 'string') {
        if (!cancelled && requestId === requestCounterRef.current) {
          setListing(null);
          setResolvedId(null);
          setError({ message: 'Invalid listing identifier.', code: 'INVALID_ID' });
          setIsLoading(false);
        }
        return;
      }

      try {
        const detail = await marketplaceService.getListingById(id);
        if (!cancelled && requestId === requestCounterRef.current) {
          setListing(detail);
          setResolvedId(id);
          setError(null);
        }
      } catch (err: unknown) {
        if (!cancelled && requestId === requestCounterRef.current) {
          setListing(null);
          setResolvedId(id);
          if (err instanceof ApiError) {
            setError({ message: err.message, code: err.code });
          } else if (err instanceof Error) {
            setError({ message: err.message });
          } else {
            setError({ message: 'Failed to load listing details.' });
          }
        }
      } finally {
        if (!cancelled && requestId === requestCounterRef.current) {
          setIsLoading(false);
        }
      }
    }

    void fetchInitial();
    return () => {
      cancelled = true;
    };
  }, [id]);

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(app)/marketplace');
    }
  };

  if (isLoading || isStale) {
    return <LoadingIndicator message="Loading listing details..." />;
  }

  if (error || !listing) {
    const isNotFound = error?.code === 'NOT_FOUND';
    return (
      <ScrollView contentContainerStyle={styles.centerContainer}>
        <Card style={styles.errorCard}>
          <Text style={styles.errorEmoji}>{isNotFound ? '🔍' : '⚠️'}</Text>
          <Text style={styles.errorTitle}>
            {isNotFound ? 'Listing Unavailable' : 'Could Not Load Listing'}
          </Text>
          <ErrorMessage
            message={error?.message || 'This listing could not be found.'}
            code={error?.code}
          />
          <View style={styles.errorActions}>
            {!isNotFound ? (
              <Button title="Retry" variant="primary" onPress={loadListing} />
            ) : null}
            <Button title="Back to Marketplace" variant="outline" onPress={handleBack} />
          </View>
        </Card>
      </ScrollView>
    );
  }

  const galleryImages =
    listing.images && listing.images.length > 0
      ? listing.images
      : listing.imageUrl
        ? [listing.imageUrl]
        : [];

  const inStock = listing.inventory?.inStock ?? false;

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.container}>
      <TouchableOpacity style={styles.backButton} onPress={handleBack}>
        <Text style={styles.backButtonText}>← Back to Marketplace</Text>
      </TouchableOpacity>

      {/* Image Gallery */}
      {galleryImages.length > 0 ? (
        <ScrollView
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          style={styles.gallery}
        >
          {galleryImages.map((uri, idx) => (
            <Image
              key={`${uri}-${idx}`}
              source={{ uri }}
              style={styles.heroImage}
              contentFit="cover"
              transition={200}
            />
          ))}
        </ScrollView>
      ) : (
        <View style={styles.heroPlaceholder}>
          <Text style={styles.heroPlaceholderIcon}>🌾</Text>
          <Text style={styles.heroPlaceholderText}>No photo provided</Text>
        </View>
      )}

      {/* Main Summary */}
      <Card style={styles.card}>
        <View style={styles.badgeRow}>
          <Badge
            label={listing.category?.name || 'Produce'}
            backgroundColor={Colors.primary[100]}
            textColor={Colors.primary[800]}
          />
          <Badge
            label={inStock ? 'In Stock' : 'Out of Stock'}
            backgroundColor={inStock ? Colors.status.successBg : Colors.status.warningBg}
            textColor={inStock ? Colors.primary[800] : Colors.accent.earth}
          />
          {listing.isVerified ? (
            <Badge
              label="Verified Listing"
              backgroundColor={Colors.status.infoBg}
              textColor={Colors.status.info}
            />
          ) : null}
        </View>

        <Text style={styles.title}>{listing.title}</Text>
        {listing.product?.name ? (
          <Text style={styles.productSubtitle}>Commodity: {listing.product.name}</Text>
        ) : null}

        <Text style={styles.price}>
          {formatNGN(listing.pricePerUnit)}{' '}
          <Text style={styles.unit}>/ {listing.unit}</Text>
        </Text>

        <View style={styles.statsGrid}>
          <View style={styles.statBox}>
            <Text style={styles.statLabel}>Min. Order</Text>
            <Text style={styles.statValue}>
              {listing.minimumOrderQuantity} {listing.unit}
            </Text>
          </View>
          <View style={styles.statBox}>
            <Text style={styles.statLabel}>Available Qty</Text>
            <Text style={styles.statValue}>
              {listing.inventory?.quantityAvailable ?? 0} {listing.unit}
            </Text>
          </View>
        </View>
      </Card>

      {/* Description */}
      <Card style={styles.card}>
        <Text style={styles.sectionTitle}>Produce Description</Text>
        <Text style={styles.description}>
          {listing.description?.trim() || 'No additional description provided by the seller.'}
        </Text>
      </Card>

      {/* Location */}
      <Card style={styles.card}>
        <Text style={styles.sectionTitle}>Origin & Pickup Location</Text>
        <Text style={styles.detailLine}>
          <Text style={styles.detailLabel}>State: </Text>
          {listing.state}
        </Text>
        <Text style={styles.detailLine}>
          <Text style={styles.detailLabel}>LGA: </Text>
          {listing.lga}
        </Text>
        {listing.pickupAddress ? (
          <Text style={styles.detailLine}>
            <Text style={styles.detailLabel}>Pickup Point: </Text>
            {listing.pickupAddress}
          </Text>
        ) : null}
      </Card>

      {/* Seller Info (Public-Safe Only) */}
      <Card style={styles.card}>
        <Text style={styles.sectionTitle}>Seller Information</Text>
        <View style={styles.sellerHeader}>
          <Text style={styles.sellerName}>
            {listing.seller?.fullName || 'AgroMarket Seller'}
          </Text>
          {listing.seller?.isVerified ? (
            <Badge
              label="✓ Verified Seller"
              backgroundColor={Colors.primary[100]}
              textColor={Colors.primary[800]}
            />
          ) : null}
        </View>
        {listing.farm?.name ? (
          <Text style={styles.farmName}>Farm: {listing.farm.name}</Text>
        ) : null}
      </Card>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: Colors.neutral.surface,
  },
  container: {
    padding: 16,
    paddingBottom: 36,
  },
  centerContainer: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 20,
    backgroundColor: Colors.neutral.surface,
  },
  backButton: {
    alignSelf: 'flex-start',
    paddingVertical: 6,
    paddingHorizontal: 2,
    marginBottom: 10,
  },
  backButtonText: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.primary[700],
  },
  gallery: {
    marginBottom: 14,
    borderRadius: 14,
  },
  heroImage: {
    width: SCREEN_WIDTH - 32,
    height: 230,
    borderRadius: 14,
    backgroundColor: Colors.neutral.borderLight,
  },
  heroPlaceholder: {
    height: 180,
    borderRadius: 14,
    backgroundColor: Colors.primary[50],
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  heroPlaceholderIcon: {
    fontSize: 40,
    marginBottom: 6,
  },
  heroPlaceholderText: {
    fontSize: 13,
    color: Colors.neutral.muted,
  },
  card: {
    marginBottom: 12,
  },
  badgeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 10,
  },
  title: {
    fontSize: 20,
    fontWeight: '800',
    color: Colors.neutral.text,
    lineHeight: 26,
  },
  productSubtitle: {
    fontSize: 13,
    color: Colors.neutral.muted,
    marginTop: 4,
  },
  price: {
    fontSize: 22,
    fontWeight: '800',
    color: Colors.primary[800],
    marginTop: 10,
  },
  unit: {
    fontSize: 14,
    fontWeight: '500',
    color: Colors.neutral.muted,
  },
  statsGrid: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 14,
  },
  statBox: {
    flex: 1,
    backgroundColor: Colors.neutral.surface,
    borderRadius: 10,
    padding: 10,
    borderWidth: 1,
    borderColor: Colors.neutral.borderLight,
  },
  statLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.neutral.muted,
    textTransform: 'uppercase',
  },
  statValue: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.neutral.charcoal,
    marginTop: 3,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.neutral.charcoal,
    marginBottom: 8,
  },
  description: {
    fontSize: 14,
    color: Colors.neutral.textSecondary,
    lineHeight: 21,
  },
  detailLine: {
    fontSize: 14,
    color: Colors.neutral.textSecondary,
    marginBottom: 4,
  },
  detailLabel: {
    fontWeight: '700',
    color: Colors.neutral.charcoal,
  },
  sellerHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  sellerName: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.neutral.text,
    flex: 1,
  },
  farmName: {
    fontSize: 13,
    color: Colors.neutral.muted,
    marginTop: 6,
  },
  errorCard: {
    padding: 20,
    alignItems: 'center',
  },
  errorEmoji: {
    fontSize: 34,
    marginBottom: 8,
  },
  errorTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: Colors.neutral.text,
    marginBottom: 12,
  },
  errorActions: {
    width: '100%',
    gap: 10,
    marginTop: 6,
  },
});
