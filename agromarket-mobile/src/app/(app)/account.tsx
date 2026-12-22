import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '@/features/auth/hooks/useAuth';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Colors } from '@/constants/colors';
import { ROLE_DEFINITIONS } from '@/constants/roles';

export default function AccountScreen() {
  const { user, signOut, refreshUser } = useAuth();
  const router = useRouter();
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);

  if (!user) return null;

  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      await refreshUser();
    } finally {
      setIsRefreshing(false);
    }
  };

  const handleSignOut = async () => {
    setIsSigningOut(true);
    try {
      await signOut();
      router.replace('/(auth)/welcome');
    } catch {
      setIsSigningOut(false);
    }
  };

  const formattedDate = user.createdAt
    ? new Date(user.createdAt).toLocaleDateString('en-GB', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      })
    : 'Recent';

  return (
    <ScrollView contentContainerStyle={styles.container}>
      {/* Profile Header Card */}
      <View style={styles.profileHeader}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>
            {(user.fullName || 'AM')
              .split(' ')
              .map((n) => n[0])
              .join('')
              .slice(0, 2)
              .toUpperCase()}
          </Text>
        </View>

        <Text style={styles.userName}>{user.fullName || 'AgroMarket User'}</Text>
        <Text style={styles.userEmail}>{user.email || 'No email attached'}</Text>

        <View style={styles.badgeRow}>
          <Badge
            label={user.isVerified ? 'VERIFIED MEMBER' : 'PENDING VERIFICATION'}
            backgroundColor={user.isVerified ? Colors.status.successBg : Colors.neutral.borderLight}
            textColor={user.isVerified ? Colors.status.success : Colors.neutral.muted}
          />
        </View>
      </View>

      {/* Account Details */}
      <Card>
        <Text style={styles.sectionTitle}>Account Details</Text>

        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Mobile Phone</Text>
          <Text style={styles.infoValue}>{user.phone || 'Not provided'}</Text>
        </View>

        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>State</Text>
          <Text style={styles.infoValue}>{user.state || 'Not set'}</Text>
        </View>

        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Local Govt (LGA)</Text>
          <Text style={styles.infoValue}>{user.lga || 'Not set'}</Text>
        </View>

        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Member Since</Text>
          <Text style={styles.infoValue}>{formattedDate}</Text>
        </View>
      </Card>

      {/* Authorized Roles */}
      <Card>
        <Text style={styles.sectionTitle}>Authorized Platform Roles</Text>
        <Text style={styles.rolesDesc}>
          Authoritatively verified from PostgreSQL `public.user_roles`:
        </Text>

        <View style={styles.rolesList}>
          {user.roles.map((role) => {
            const meta = ROLE_DEFINITIONS[role];
            return (
              <View key={role} style={styles.roleItem}>
                <Badge
                  label={meta.label}
                  backgroundColor={meta.badgeBg}
                  textColor={meta.badgeText}
                />
                <Text style={styles.roleItemDesc}>{meta.shortDescription}</Text>
              </View>
            );
          })}
        </View>
      </Card>

      {/* Account Actions */}
      <Card>
        <Text style={styles.sectionTitle}>Session & Sync</Text>

        <Button
          title="Refresh Profile from Backend"
          variant="outline"
          isLoading={isRefreshing}
          onPress={handleRefresh}
          style={styles.refreshButton}
        />

        <Button
          title="Sign Out"
          variant="danger"
          isLoading={isSigningOut}
          onPress={handleSignOut}
          style={styles.signOutButton}
        />
      </Card>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 16,
    paddingBottom: 40,
    backgroundColor: Colors.neutral.surface,
  },
  profileHeader: {
    alignItems: 'center',
    paddingVertical: 20,
    marginBottom: 12,
  },
  avatar: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: Colors.primary[700],
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
    shadowColor: Colors.primary[900],
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 3,
  },
  avatarText: {
    fontSize: 24,
    fontWeight: '800',
    color: Colors.neutral.white,
  },
  userName: {
    fontSize: 20,
    fontWeight: '800',
    color: Colors.neutral.charcoal,
  },
  userEmail: {
    fontSize: 13,
    color: Colors.neutral.muted,
    marginTop: 2,
    marginBottom: 8,
  },
  badgeRow: {
    marginTop: 4,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.neutral.charcoal,
    marginBottom: 12,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: Colors.neutral.borderLight,
  },
  infoLabel: {
    fontSize: 13,
    color: Colors.neutral.muted,
  },
  infoValue: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.neutral.charcoal,
  },
  rolesDesc: {
    fontSize: 12,
    color: Colors.neutral.muted,
    marginBottom: 12,
  },
  rolesList: {
    gap: 10,
  },
  roleItem: {
    backgroundColor: Colors.neutral.surface,
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.neutral.border,
  },
  roleItemDesc: {
    fontSize: 12,
    color: Colors.neutral.muted,
    marginTop: 6,
    lineHeight: 16,
  },
  refreshButton: {
    marginBottom: 12,
  },
  signOutButton: {
    width: '100%',
  },
});
