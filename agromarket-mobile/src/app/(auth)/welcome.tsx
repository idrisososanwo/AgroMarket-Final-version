import React from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button } from '@/components/ui/Button';
import { Colors } from '@/constants/colors';

export default function WelcomeScreen() {
  const router = useRouter();

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.container}>
        {/* Branding Hero */}
        <View style={styles.heroSection}>
          <View style={styles.logoBadge}>
            <Text style={styles.logoIcon}>🌾</Text>
          </View>
          <Text style={styles.brandTitle}>AgroMarket</Text>
          <Text style={styles.tagline}>
            {"Nigeria's Digital Agricultural Marketplace & Food Security Network"}
          </Text>
        </View>

        {/* Feature Highlights */}
        <View style={styles.featuresSection}>
          <View style={styles.featureItem}>
            <Text style={styles.featureIcon}>🚜</Text>
            <View style={styles.featureTextContainer}>
              <Text style={styles.featureTitle}>Direct Farm-to-Market</Text>
              <Text style={styles.featureDesc}>
                Connect directly with certified farmers, aggregators, and wholesale buyers.
              </Text>
            </View>
          </View>

          <View style={styles.featureItem}>
            <Text style={styles.featureIcon}>🛡️</Text>
            <View style={styles.featureTextContainer}>
              <Text style={styles.featureTitle}>Secured Transactions</Text>
              <Text style={styles.featureDesc}>
                Safe escrow payments and verified trade settlements.
              </Text>
            </View>
          </View>

          <View style={styles.featureItem}>
            <Text style={styles.featureIcon}>👥</Text>
            <View style={styles.featureTextContainer}>
              <Text style={styles.featureTitle}>Unified Multi-Role Ecosystem</Text>
              <Text style={styles.featureDesc}>
                Growers, off-takers, logistics, equipment owners, and experts in one app.
              </Text>
            </View>
          </View>
        </View>

        {/* Action CTAs */}
        <View style={styles.ctaSection}>
          <Button
            title="Create an Account"
            size="lg"
            variant="primary"
            onPress={() => router.push('/(auth)/register')}
            style={styles.primaryButton}
          />

          <Button
            title="Sign In"
            size="lg"
            variant="outline"
            onPress={() => router.push('/(auth)/login')}
            style={styles.secondaryButton}
          />

          <Text style={styles.termsNote}>
            {"By continuing, you agree to AgroMarket's Terms of Service and Privacy Policy."}
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.neutral.surface,
  },
  container: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingVertical: 32,
    justifyContent: 'space-between',
  },
  heroSection: {
    alignItems: 'center',
    marginTop: 20,
    marginBottom: 32,
  },
  logoBadge: {
    width: 80,
    height: 80,
    borderRadius: 24,
    backgroundColor: Colors.primary[100],
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
    borderWidth: 2,
    borderColor: Colors.primary[300],
  },
  logoIcon: {
    fontSize: 42,
  },
  brandTitle: {
    fontSize: 32,
    fontWeight: '800',
    color: Colors.primary[900],
    letterSpacing: -0.5,
    marginBottom: 8,
  },
  tagline: {
    fontSize: 15,
    color: Colors.neutral.muted,
    textAlign: 'center',
    lineHeight: 22,
    maxWidth: 320,
  },
  featuresSection: {
    marginVertical: 16,
    gap: 16,
  },
  featureItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.neutral.white,
    padding: 16,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.neutral.border,
    gap: 14,
  },
  featureIcon: {
    fontSize: 28,
  },
  featureTextContainer: {
    flex: 1,
  },
  featureTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.neutral.charcoal,
    marginBottom: 2,
  },
  featureDesc: {
    fontSize: 13,
    color: Colors.neutral.muted,
    lineHeight: 18,
  },
  ctaSection: {
    marginTop: 28,
    gap: 12,
  },
  primaryButton: {
    width: '100%',
  },
  secondaryButton: {
    width: '100%',
  },
  termsNote: {
    fontSize: 11,
    color: Colors.neutral.subtle,
    textAlign: 'center',
    marginTop: 8,
    lineHeight: 16,
  },
});
