import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Switch } from 'react-native';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Colors } from '@/constants/colors';
import { config } from '@/config/env';
import appConfig from '../../../app.json';

export default function SettingsScreen() {
  const [notifyTradeUpdates, setNotifyTradeUpdates] = useState(true);
  const [notifyPriceAlerts, setNotifyPriceAlerts] = useState(false);

  const appVersion = appConfig.expo.version || '1.0.0';
  const buildScheme = appConfig.expo.scheme || 'agromarket';

  return (
    <ScrollView contentContainerStyle={styles.container}>
      {/* App Information */}
      <Card>
        <Text style={styles.sectionTitle}>Application Information</Text>

        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Client Version</Text>
          <Text style={styles.infoValue}>v{appVersion}</Text>
        </View>

        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Platform Framework</Text>
          <Text style={styles.infoValue}>React Native (Expo SDK 58)</Text>
        </View>

        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>URL Scheme</Text>
          <Text style={styles.infoValue}>{buildScheme}://</Text>
        </View>

        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Environment</Text>
          <Badge
            label={config.isDevelopment ? 'DEVELOPMENT' : 'PRODUCTION'}
            backgroundColor={config.isDevelopment ? '#fef3c7' : Colors.primary[100]}
            textColor={config.isDevelopment ? '#92400e' : Colors.primary[800]}
          />
        </View>
      </Card>

      {/* Backend & Security */}
      <Card>
        <Text style={styles.sectionTitle}>Backend Architecture</Text>

        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Connected API Base</Text>
          <Text style={[styles.infoValue, styles.apiValue]}>{config.apiBaseUrl}</Text>
        </View>

        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Session Keystore</Text>
          <Text style={styles.infoValue}>Hardware Keystore (SecureStore)</Text>
        </View>

        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Token Spec</Text>
          <Text style={styles.infoValue}>Bearer JWT (/api/v1/*)</Text>
        </View>

        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Database Core</Text>
          <Text style={styles.infoValue}>PostgreSQL (Supabase RLS)</Text>
        </View>
      </Card>

      {/* Notification Preferences (Placeholder) */}
      <Card>
        <View style={styles.preferenceHeader}>
          <Text style={styles.sectionTitle}>Notification Preferences</Text>
          <Badge label="UPCOMING" backgroundColor="#f1f5f9" textColor="#475569" />
        </View>
        <Text style={styles.noticeText}>
          Push notification registration (`/api/v1/notifications/token`) is scheduled for a future
          phase. Local toggles below preview future preference settings:
        </Text>

        <View style={styles.switchRow}>
          <View style={styles.switchTextGroup}>
            <Text style={styles.switchLabel}>Trade & Order Updates</Text>
            <Text style={styles.switchSubtext}>
              Instant notifications when orders, payments, or escrow settlements change.
            </Text>
          </View>
          <Switch
            value={notifyTradeUpdates}
            onValueChange={setNotifyTradeUpdates}
            trackColor={{ false: Colors.neutral.border, true: Colors.primary[600] }}
            thumbColor={Colors.neutral.white}
          />
        </View>

        <View style={styles.switchRow}>
          <View style={styles.switchTextGroup}>
            <Text style={styles.switchLabel}>Market Price Intelligence Alerts</Text>
            <Text style={styles.switchSubtext}>
              Notifies when bulk produce prices fluctuate across your registered state.
            </Text>
          </View>
          <Switch
            value={notifyPriceAlerts}
            onValueChange={setNotifyPriceAlerts}
            trackColor={{ false: Colors.neutral.border, true: Colors.primary[600] }}
            thumbColor={Colors.neutral.white}
          />
        </View>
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
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.neutral.charcoal,
    marginBottom: 12,
  },
  preferenceHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  noticeText: {
    fontSize: 12,
    color: Colors.neutral.muted,
    lineHeight: 16,
    marginBottom: 12,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: Colors.neutral.borderLight,
  },
  infoLabel: {
    fontSize: 13,
    color: Colors.neutral.muted,
  },
  infoValue: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.neutral.charcoal,
  },
  apiValue: {
    maxWidth: 200,
    textAlign: 'right',
    fontSize: 12,
  },
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: Colors.neutral.borderLight,
  },
  switchTextGroup: {
    flex: 1,
    paddingRight: 16,
  },
  switchLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.neutral.charcoal,
  },
  switchSubtext: {
    fontSize: 12,
    color: Colors.neutral.muted,
    marginTop: 2,
    lineHeight: 16,
  },
});
