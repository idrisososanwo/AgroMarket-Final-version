import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '@/features/auth/hooks/useAuth';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Colors } from '@/constants/colors';
import { ROLE_DEFINITIONS } from '@/constants/roles';

export default function HomeScreen() {
  const { user, activeRole, setActiveRole } = useAuth();
  const router = useRouter();

  if (!user) return null;

  const roles = user.roles || ['BUYER'];
  const currentRoleMeta = activeRole ? ROLE_DEFINITIONS[activeRole] : null;

  return (
    <ScrollView contentContainerStyle={styles.container}>
      {/* Welcome Banner */}
      <View style={styles.welcomeCard}>
        <View style={styles.welcomeTextGroup}>
          <Text style={styles.greeting}>Welcome,</Text>
          <Text style={styles.userName}>{user.fullName || 'AgroMarket Member'}</Text>
          <Text style={styles.userLocation}>
            📍 {user.lga || 'LGA'}, {user.state || 'Nigeria'}
          </Text>
        </View>
        <View style={styles.verifiedBadgeContainer}>
          <Badge
            label={user.isVerified ? 'VERIFIED' : 'UNVERIFIED'}
            backgroundColor={user.isVerified ? Colors.status.successBg : Colors.neutral.borderLight}
            textColor={user.isVerified ? Colors.status.success : Colors.neutral.muted}
          />
        </View>
      </View>

      {/* Role Switcher / Multi-Role Foundation */}
      <Card style={styles.roleCard}>
        <View style={styles.roleCardHeader}>
          <View>
            <Text style={styles.roleCardTitle}>Active Operational View</Text>
            <Text style={styles.roleCardSubtitle}>
              Switch between your authorized account roles:
            </Text>
          </View>
          {currentRoleMeta ? (
            <Badge
              label={currentRoleMeta.label}
              backgroundColor={currentRoleMeta.badgeBg}
              textColor={currentRoleMeta.badgeText}
            />
          ) : null}
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.roleChipsScroll}>
          {roles.map((role) => {
            const meta = ROLE_DEFINITIONS[role];
            const isActive = activeRole === role;
            return (
              <TouchableOpacity
                key={role}
                style={[styles.roleChip, isActive && styles.roleChipActive]}
                onPress={() => setActiveRole(role)}
              >
                <Text style={[styles.roleChipText, isActive && styles.roleChipTextActive]}>
                  {meta.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {currentRoleMeta ? (
          <View style={styles.roleDescContainer}>
            <Text style={styles.roleDescText}>{currentRoleMeta.shortDescription}</Text>
          </View>
        ) : null}
      </Card>

      {/* Role-Specific Quick Actions */}
      <Card>
        <Text style={styles.sectionTitle}>
          {currentRoleMeta ? `${currentRoleMeta.label} Actions` : 'Quick Actions'}
        </Text>

        <View style={styles.actionGrid}>
          <TouchableOpacity
            style={styles.actionButton}
            onPress={() => router.push('/(app)/marketplace')}
          >
            <Text style={styles.actionIcon}>🛒</Text>
            <Text style={styles.actionLabel}>Browse Market</Text>
          </TouchableOpacity>

          {(activeRole === 'FARMER' || activeRole === 'BUSINESS' || activeRole === 'ADMIN') ? (
            <TouchableOpacity
              style={styles.actionButton}
              onPress={() => {
                // Navigation placeholder for upload ticket
                router.push('/(app)/marketplace');
              }}
            >
              <Text style={styles.actionIcon}>📸</Text>
              <Text style={styles.actionLabel}>Produce Camera</Text>
            </TouchableOpacity>
          ) : null}

          <TouchableOpacity
            style={styles.actionButton}
            onPress={() => router.push('/(app)/account')}
          >
            <Text style={styles.actionIcon}>📄</Text>
            <Text style={styles.actionLabel}>My Profile</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.actionButton}
            onPress={() => router.push('/(app)/settings')}
          >
            <Text style={styles.actionIcon}>🔒</Text>
            <Text style={styles.actionLabel}>Security</Text>
          </TouchableOpacity>
        </View>
      </Card>

      {/* Marketplace Entry Point */}
      <Card style={styles.marketBanner}>
        <View style={styles.marketBannerHeader}>
          <Text style={styles.marketBannerTitle}>AgroMarket Exchange</Text>
          <Text style={styles.marketBannerDesc}>
            Trade cassava, maize, grains, livestock, equipment rentals, and agronomy services across
            all 36 Nigerian States.
          </Text>
        </View>
        <Button
          title="Explore Marketplace"
          variant="secondary"
          size="md"
          onPress={() => router.push('/(app)/marketplace')}
        />
      </Card>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 16,
    paddingBottom: 32,
    backgroundColor: Colors.neutral.surface,
  },
  welcomeCard: {
    backgroundColor: Colors.primary[900],
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  welcomeTextGroup: {
    flex: 1,
  },
  greeting: {
    fontSize: 14,
    color: Colors.primary[300],
    fontWeight: '600',
  },
  userName: {
    fontSize: 22,
    fontWeight: '800',
    color: Colors.neutral.white,
    marginVertical: 4,
  },
  userLocation: {
    fontSize: 13,
    color: Colors.primary[200],
  },
  verifiedBadgeContainer: {
    marginLeft: 8,
  },
  roleCard: {
    backgroundColor: Colors.neutral.white,
  },
  roleCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  roleCardTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.neutral.charcoal,
  },
  roleCardSubtitle: {
    fontSize: 12,
    color: Colors.neutral.muted,
    marginTop: 2,
  },
  roleChipsScroll: {
    flexDirection: 'row',
    marginVertical: 6,
  },
  roleChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: Colors.neutral.border,
    backgroundColor: Colors.neutral.surface,
    marginRight: 8,
  },
  roleChipActive: {
    backgroundColor: Colors.primary[700],
    borderColor: Colors.primary[700],
  },
  roleChipText: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.neutral.charcoal,
  },
  roleChipTextActive: {
    color: Colors.neutral.white,
  },
  roleDescContainer: {
    marginTop: 10,
    padding: 10,
    backgroundColor: Colors.neutral.surface,
    borderRadius: 8,
  },
  roleDescText: {
    fontSize: 12,
    color: Colors.neutral.muted,
    lineHeight: 18,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.neutral.charcoal,
    marginBottom: 14,
  },
  actionGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  actionButton: {
    flexBasis: '47%',
    flexGrow: 1,
    backgroundColor: Colors.neutral.surface,
    padding: 14,
    borderRadius: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.neutral.border,
  },
  actionIcon: {
    fontSize: 26,
    marginBottom: 6,
  },
  actionLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.neutral.charcoal,
  },
  marketBanner: {
    backgroundColor: Colors.primary[50],
    borderColor: Colors.primary[200],
  },
  marketBannerHeader: {
    marginBottom: 14,
  },
  marketBannerTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: Colors.primary[900],
    marginBottom: 6,
  },
  marketBannerDesc: {
    fontSize: 13,
    color: Colors.primary[800],
    lineHeight: 18,
  },
});
