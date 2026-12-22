import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  TouchableOpacity,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '@/features/auth/hooks/useAuth';
import { validateRegistration } from '@/features/auth/validation/authValidation';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { ErrorMessage } from '@/components/ui/ErrorMessage';
import { Badge } from '@/components/ui/Badge';
import { Colors } from '@/constants/colors';
import { NIGERIAN_STATES } from '@/constants/states';
import {
  SELF_ASSIGNABLE_ROLES,
  SelfAssignableRole,
  ROLE_DEFINITIONS,
} from '@/constants/roles';
import { RegisterPayload } from '@/types/auth';

export default function RegisterScreen() {
  const router = useRouter();
  const { register } = useAuth();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [state, setState] = useState<string>('Lagos');
  const [lga, setLga] = useState('');
  const [primaryRole, setPrimaryRole] = useState<SelfAssignableRole>('BUYER');
  const [additionalRoles, setAdditionalRoles] = useState<SelfAssignableRole[]>([]);

  // Conditional fields
  const [farmName, setFarmName] = useState('');
  const [produceTypes, setProduceTypes] = useState('');
  const [businessName, setBusinessName] = useState('');
  const [servicesOffered, setServicesOffered] = useState('');
  const [bio, setBio] = useState('');

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showStatePicker, setShowStatePicker] = useState(false);

  const toggleAdditionalRole = (role: SelfAssignableRole) => {
    if (role === primaryRole) return;
    setAdditionalRoles((prev) =>
      prev.includes(role) ? prev.filter((r) => r !== role) : [...prev, role],
    );
  };

  const handleRegister = async () => {
    setServerError(null);

    const payload: RegisterPayload = {
      fullName,
      email,
      phone,
      password,
      state,
      lga,
      roleType: primaryRole,
      additionalRoles: additionalRoles.filter((r) => r !== primaryRole),
      farmName: primaryRole === 'FARMER' || additionalRoles.includes('FARMER') ? farmName : undefined,
      produceTypes:
        primaryRole === 'FARMER' || additionalRoles.includes('FARMER') ? produceTypes : undefined,
      businessName:
        primaryRole === 'BUSINESS' || additionalRoles.includes('BUSINESS') ? businessName : undefined,
      servicesOffered:
        primaryRole === 'SERVICE_PROVIDER' || additionalRoles.includes('SERVICE_PROVIDER')
          ? servicesOffered
          : undefined,
      bio: bio ? bio.trim() : undefined,
    };

    const validation = validateRegistration(payload);
    if (!validation.isValid) {
      setErrors(validation.errors);
      return;
    }

    setErrors({});
    setIsSubmitting(true);

    try {
      await register(payload);
      router.replace('/(app)/home');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Registration failed. Please try again.';
      setServerError(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.keyboardAvoid}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <View style={styles.header}>
          <Text style={styles.title}>Join AgroMarket</Text>
          <Text style={styles.subtitle}>
            Register for the unified digital agricultural marketplace. Every account receives Buyer
            access automatically.
          </Text>
        </View>

        {serverError ? <ErrorMessage message={serverError} /> : null}

        <View style={styles.card}>
          <Text style={styles.sectionHeader}>Personal & Contact Details</Text>

          <Input
            label="Full Name *"
            placeholder="e.g. Alaba Johnson"
            value={fullName}
            onChangeText={(v) => {
              setFullName(v);
              if (errors.fullName) setErrors((prev) => ({ ...prev, fullName: '' }));
            }}
            error={errors.fullName}
          />

          <Input
            label="Email Address *"
            placeholder="you@example.ng"
            value={email}
            onChangeText={(v) => {
              setEmail(v);
              if (errors.email) setErrors((prev) => ({ ...prev, email: '' }));
            }}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            error={errors.email}
          />

          <Input
            label="Nigerian Mobile Phone Number *"
            placeholder="08012345678"
            value={phone}
            onChangeText={(v) => {
              setPhone(v);
              if (errors.phone) setErrors((prev) => ({ ...prev, phone: '' }));
            }}
            keyboardType="phone-pad"
            helperText="Format: 080... or +234..."
            error={errors.phone}
          />

          <Input
            label="Password (min. 8 characters) *"
            placeholder="Choose a strong password"
            value={password}
            onChangeText={(v) => {
              setPassword(v);
              if (errors.password) setErrors((prev) => ({ ...prev, password: '' }));
            }}
            isPassword
            error={errors.password}
          />

          {/* State Selector */}
          <View style={styles.formGroup}>
            <Text style={styles.fieldLabel}>State *</Text>
            <TouchableOpacity
              style={styles.pickerButton}
              onPress={() => setShowStatePicker(!showStatePicker)}
            >
              <Text style={styles.pickerButtonText}>{state}</Text>
              <Text style={styles.pickerArrow}>{showStatePicker ? '▲' : '▼'}</Text>
            </TouchableOpacity>

            {showStatePicker ? (
              <View style={styles.stateDropdown}>
                <ScrollView style={styles.stateScroll} nestedScrollEnabled>
                  {NIGERIAN_STATES.map((st) => (
                    <TouchableOpacity
                      key={st}
                      style={[styles.stateOption, st === state && styles.stateOptionSelected]}
                      onPress={() => {
                        setState(st);
                        setShowStatePicker(false);
                      }}
                    >
                      <Text
                        style={[
                          styles.stateOptionText,
                          st === state && styles.stateOptionTextSelected,
                        ]}
                      >
                        {st}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>
            ) : null}
            {errors.state ? <Text style={styles.errorText}>{errors.state}</Text> : null}
          </View>

          <Input
            label="Local Government Area (LGA) *"
            placeholder="e.g. Ibarapa East"
            value={lga}
            onChangeText={(v) => {
              setLga(v);
              if (errors.lga) setErrors((prev) => ({ ...prev, lga: '' }));
            }}
            error={errors.lga}
          />
        </View>

        {/* Primary Role Selection */}
        <View style={styles.card}>
          <Text style={styles.sectionHeader}>Primary Operational Role *</Text>
          <Text style={styles.sectionHelper}>
            Select your main role. (ADMIN role cannot be self-selected).
          </Text>

          {errors.roleType ? <Text style={styles.errorText}>{errors.roleType}</Text> : null}

          <View style={styles.roleGrid}>
            {SELF_ASSIGNABLE_ROLES.map((role) => {
              const meta = ROLE_DEFINITIONS[role];
              const isSelected = primaryRole === role;
              return (
                <TouchableOpacity
                  key={role}
                  style={[styles.roleCard, isSelected && styles.roleCardSelected]}
                  onPress={() => {
                    setPrimaryRole(role);
                    setAdditionalRoles((prev) => prev.filter((r) => r !== role));
                  }}
                >
                  <View style={styles.roleHeader}>
                    <Badge
                      label={meta.label}
                      backgroundColor={isSelected ? Colors.primary[700] : meta.badgeBg}
                      textColor={isSelected ? Colors.neutral.white : meta.badgeText}
                    />
                  </View>
                  <Text style={styles.roleDesc}>{meta.shortDescription}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* Additional Multi-Roles */}
        <View style={styles.card}>
          <Text style={styles.sectionHeader}>Additional Capabilities (Optional)</Text>
          <Text style={styles.sectionHelper}>
            Hold multiple roles under one account? Select any additional roles that apply to you:
          </Text>

          <View style={styles.additionalRolesContainer}>
            {SELF_ASSIGNABLE_ROLES.filter((r) => r !== primaryRole && r !== 'BUYER').map((r) => {
              const isChecked = additionalRoles.includes(r);
              return (
                <TouchableOpacity
                  key={r}
                  style={[styles.checkboxRow, isChecked && styles.checkboxRowActive]}
                  onPress={() => toggleAdditionalRole(r)}
                >
                  <View style={[styles.checkbox, isChecked && styles.checkboxChecked]}>
                    {isChecked ? <Text style={styles.checkmark}>✓</Text> : null}
                  </View>
                  <Text style={styles.checkboxLabel}>{ROLE_DEFINITIONS[r].label}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* Conditional Role Details */}
        {(primaryRole === 'FARMER' || additionalRoles.includes('FARMER')) ? (
          <View style={styles.card}>
            <Text style={styles.sectionHeader}>Farmer Details</Text>
            <Input
              label="Farm Name"
              placeholder="e.g. Sunshine Agro Farms"
              value={farmName}
              onChangeText={setFarmName}
            />
            <Input
              label="Produce Types"
              placeholder="e.g. Cassava, Maize, Yam, Tomatoes"
              value={produceTypes}
              onChangeText={setProduceTypes}
            />
          </View>
        ) : null}

        {(primaryRole === 'BUSINESS' || additionalRoles.includes('BUSINESS')) ? (
          <View style={styles.card}>
            <Text style={styles.sectionHeader}>Business Details</Text>
            <Input
              label="Registered Business Name"
              placeholder="e.g. Apex Agri-Procurement Ltd"
              value={businessName}
              onChangeText={setBusinessName}
            />
          </View>
        ) : null}

        {(primaryRole === 'SERVICE_PROVIDER' || additionalRoles.includes('SERVICE_PROVIDER')) ? (
          <View style={styles.card}>
            <Text style={styles.sectionHeader}>Service Provider Details</Text>
            <Input
              label="Services Offered"
              placeholder="e.g. Cold storage, refrigerated trucking, agronomy testing"
              value={servicesOffered}
              onChangeText={setServicesOffered}
            />
          </View>
        ) : null}

        <View style={styles.card}>
          <Input
            label="Brief Bio / Introduction (Optional)"
            placeholder="Tell other AgroMarket members about your agricultural operations..."
            value={bio}
            onChangeText={setBio}
            multiline
            numberOfLines={3}
          />
        </View>

        <Button
          title="Complete Registration"
          size="lg"
          variant="primary"
          isLoading={isSubmitting}
          onPress={handleRegister}
          style={styles.submitButton}
        />

        <View style={styles.footer}>
          <Text style={styles.footerText}>Already registered? </Text>
          <TouchableOpacity onPress={() => router.push('/(auth)/login')}>
            <Text style={styles.linkText}>Sign In</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  keyboardAvoid: {
    flex: 1,
    backgroundColor: Colors.neutral.surface,
  },
  container: {
    padding: 20,
    paddingBottom: 40,
  },
  header: {
    marginBottom: 20,
  },
  title: {
    fontSize: 26,
    fontWeight: '800',
    color: Colors.neutral.text,
    marginBottom: 6,
  },
  subtitle: {
    fontSize: 14,
    color: Colors.neutral.muted,
    lineHeight: 20,
  },
  card: {
    backgroundColor: Colors.neutral.white,
    padding: 18,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.neutral.border,
    marginBottom: 16,
  },
  sectionHeader: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.neutral.charcoal,
    marginBottom: 4,
  },
  sectionHelper: {
    fontSize: 13,
    color: Colors.neutral.muted,
    marginBottom: 14,
  },
  formGroup: {
    marginBottom: 16,
  },
  fieldLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.neutral.charcoal,
    marginBottom: 6,
  },
  pickerButton: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: Colors.neutral.white,
    borderWidth: 1.5,
    borderColor: Colors.neutral.border,
    borderRadius: 10,
    paddingHorizontal: 14,
    minHeight: 48,
  },
  pickerButtonText: {
    fontSize: 15,
    color: Colors.neutral.text,
  },
  pickerArrow: {
    fontSize: 12,
    color: Colors.neutral.muted,
  },
  stateDropdown: {
    marginTop: 6,
    backgroundColor: Colors.neutral.white,
    borderWidth: 1,
    borderColor: Colors.neutral.border,
    borderRadius: 10,
    maxHeight: 180,
  },
  stateScroll: {
    padding: 6,
  },
  stateOption: {
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 6,
  },
  stateOptionSelected: {
    backgroundColor: Colors.primary[100],
  },
  stateOptionText: {
    fontSize: 14,
    color: Colors.neutral.charcoal,
  },
  stateOptionTextSelected: {
    color: Colors.primary[900],
    fontWeight: '700',
  },
  roleGrid: {
    gap: 10,
  },
  roleCard: {
    padding: 14,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: Colors.neutral.border,
    backgroundColor: Colors.neutral.surface,
  },
  roleCardSelected: {
    borderColor: Colors.primary[700],
    backgroundColor: Colors.primary[50],
  },
  roleHeader: {
    marginBottom: 6,
  },
  roleDesc: {
    fontSize: 13,
    color: Colors.neutral.muted,
    lineHeight: 18,
  },
  additionalRolesContainer: {
    gap: 10,
  },
  checkboxRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.neutral.border,
    gap: 12,
  },
  checkboxRowActive: {
    borderColor: Colors.primary[600],
    backgroundColor: Colors.primary[50],
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: Colors.neutral.subtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxChecked: {
    backgroundColor: Colors.primary[700],
    borderColor: Colors.primary[700],
  },
  checkmark: {
    color: Colors.neutral.white,
    fontSize: 13,
    fontWeight: 'bold',
  },
  checkboxLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.neutral.charcoal,
  },
  errorText: {
    fontSize: 12,
    color: Colors.status.error,
    marginTop: 4,
    marginBottom: 8,
  },
  submitButton: {
    marginVertical: 12,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 16,
  },
  footerText: {
    fontSize: 14,
    color: Colors.neutral.muted,
  },
  linkText: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.primary[700],
  },
});
