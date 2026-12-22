# AgroMarket Mobile Client

The genuine cross-platform native mobile application for **AgroMarket** (Android & iOS), built with React Native and Expo Router.

This application is **not a Progressive Web App (PWA)** or web view wrapper. It connects directly to the unified AgroMarket backend and PostgreSQL production database, utilizing Supabase Authentication with hardware keystore session encryption via `expo-secure-store` and the versioned REST API (`/api/v1/*`).

---

## 1. Architecture & Technology Stack

- **Framework:** React Native (0.88) with Expo (SDK 58)
- **Routing:** Expo Router (File-based navigation, typed routes)
- **Language:** TypeScript 5.8 (Strict mode)
- **Authentication:** Supabase Auth + Hardware Keystore (`expo-secure-store`)
- **API Client:** Centralized typed REST client with Bearer JWT injection & timeout protection
- **Ecosystem Roles Supported (All 8 Platform Roles):**
  - `BUYER` (Consumer / Retail Buyer)
  - `FARMER` (Grower / Producer)
  - `BUSINESS` (Agri-Business / Commercial Off-taker)
  - `SERVICE_PROVIDER` (Logistics / Storage / Extension)
  - `EQUIPMENT_OWNER` (Tractors / Implements / Machinery)
  - `JOB_SEEKER` (Farm Labor / Agronomy Professionals)
  - `EXPERT` (Soil & Crop Consultants / Agronomists)
  - `ADMIN` (Platform Governance — server-granted only)
- **Multi-Role Capability:** Accounts can hold multiple roles simultaneously; users can switch their active operational perspective dynamically.
- **Security Invariant:** Client-side self-assignment of `ADMIN` is strictly forbidden and rejected at both client and server validation layers.

---

## 2. Directory Structure

```
agromarket-mobile/
├── .env.example              # Client-safe environment template
├── app.json                  # Expo application manifest & deep link scheme (agromarket://)
├── package.json              # Dependency specifications & scripts
├── tsconfig.json             # Strict TypeScript compiler options with @/ aliases
├── vitest.config.ts          # Automated unit testing configuration
├── eslint.config.js          # Flat ESLint configuration for Expo SDK 58
├── src/
│   ├── app/                  # Expo Router navigation routes
│   │   ├── _layout.tsx       # Root layout with AuthProvider & SafeAreaProvider
│   │   ├── index.tsx         # Gateway route (redirects based on auth state)
│   │   ├── (auth)/           # Unauthenticated authentication stack
│   │   │   ├── _layout.tsx   # Stack layout for auth screens
│   │   │   ├── welcome.tsx   # AgroMarket branded welcome & CTA
│   │   │   ├── login.tsx     # Email & password login
│   │   │   └── register.tsx  # Multi-role registration with Nigerian validation
│   │   └── (app)/            # Protected application shell
│   │       ├── _layout.tsx   # Protected Tab layout (Home, Market, Account, Settings)
│   │       ├── home.tsx      # Dashboard with role badge & active role switcher
│   │       ├── marketplace.tsx # Marketplace search & transparent catalog status
│   │       ├── account.tsx   # Profile details & secure sign-out
│   │       └── settings.tsx  # App version, backend config, & notification preview
│   ├── components/
│   │   └── ui/               # Reusable, accessible UI components
│   │       ├── Button.tsx    # Multi-variant button with loading & touch targets
│   │       ├── Input.tsx     # Accessible input with error display & password toggle
│   │       ├── Card.tsx      # Elevated card container
│   │       ├── Badge.tsx     # Role and verification status pill
│   │       ├── LoadingIndicator.tsx # Accessible loading spinner
│   │       └── ErrorMessage.tsx     # Standardized error banner
│   ├── config/
│   │   └── env.ts            # Typed environment reader with fallbacks
│   ├── constants/
│   │   ├── colors.ts         # AgroMarket agricultural brand palette
│   │   ├── states.ts         # All 36 Nigerian States + FCT Abuja
│   │   └── roles.ts          # Role definitions, badges, & anti-admin rules
│   ├── features/
│   │   └── auth/             # Modular authentication feature
│   │       ├── context/      # Reactive AuthContext & AuthProvider
│   │       ├── hooks/        # useAuth hook
│   │       ├── services/     # authService coordinating Supabase & REST API
│   │       └── validation/   # authValidation (Nigerian phone, states, roles)
│   ├── lib/
│   │   ├── api/
│   │   │   └── client.ts     # Centralized fetch wrapper with timeout & Bearer JWT
│   │   └── auth/
│   │       ├── secureStore.ts # Expo SecureStore storage adapter
│   │       └── supabase.ts   # Client-side Supabase client initialization
│   ├── types/
│   │   ├── api.ts            # ApiResponse and ApiError contracts
│   │   └── auth.ts           # AuthUser, RegisterPayload, AuthSession
│   └── __tests__/            # Automated unit test suites
│       ├── api-client.test.ts
│       ├── auth-state.test.ts
│       ├── role-switching.test.ts
│       └── validation.test.ts
```

---

## 3. Environment Setup & Configuration

1. Copy `.env.example` to `.env`:
   ```bash
   cp .env.example .env
   ```

2. Configure variables in `.env`:
   ```ini
   # API Base URL of the AgroMarket Backend:
   # - For production backend: https://agro-market-final-version-6hzc.vercel.app
   # - For local Android emulator: http://10.0.2.2:3000
   # - For physical device on local Wi-Fi: http://192.168.x.x:3000
   EXPO_PUBLIC_API_BASE_URL=https://agro-market-final-version-6hzc.vercel.app

   # Public Supabase credentials (safe for client distribution; secured by RLS):
   EXPO_PUBLIC_SUPABASE_URL=https://your-project-id.supabase.co
   EXPO_PUBLIC_SUPABASE_ANON_KEY=your-supabase-public-anon-key

   # Deep Linking Scheme
   EXPO_PUBLIC_APP_SCHEME=agromarket
   ```

> [!CAUTION]
> **Zero Secrets Policy:** Never place `SUPABASE_SERVICE_ROLE_KEY`, `PAYSTACK_SECRET_KEY`, or `FLUTTERWAVE_SECRET_KEY` in the mobile application. All privileged operations execute exclusively on the backend serverless endpoints.

---

## 4. Development & Running the App

### Starting the Expo Development Server
Navigate to the mobile directory and launch Metro:
```bash
npm start
```
Or with cleared cache:
```bash
npx expo start -c
```

### Running on Android
1. **Android Emulator:**
   - Ensure Android Studio is installed with an active Android Virtual Device (AVD).
   - Start the emulator from Android Studio or via CLI:
     ```bash
     emulator -avd <Your_AVD_Name>
     ```
   - Press `a` in the Expo terminal, or execute:
     ```bash
     npm run android
     ```
2. **Physical Android Phone:**
   - Install **Expo Go** from Google Play Store.
   - Ensure your phone and development machine are connected to the same Wi-Fi network.
   - Scan the QR code displayed in your terminal using the Expo Go app.

### Running on iOS
- **Local macOS Environment:**
  - Launch Xcode Simulator and execute:
    ```bash
    npm run ios
    ```
  - Or scan the terminal QR code using the iOS Camera app with Expo Go installed from Apple's App Store.
- **Windows / Linux Development Environment:**
  - Direct local iOS simulator compilation requires macOS.
  - Development on iOS can be performed by connecting a physical iPhone via Expo Go on the same Wi-Fi network.
  - Production iOS native app store binaries (`.ipa`) are built in the cloud using **EAS Build** (`npx eas build --platform ios`).

---

## 5. Build, Lint & Test Commands

All validation checks can be executed locally:

| Command | Purpose | Expected Result |
| :--- | :--- | :--- |
| `npm test` | Runs all 25 unit tests via Vitest | `4 passed (4)`, `25 passed (25)` |
| `npm run typecheck` | Validates TypeScript types (`tsc --noEmit`) | Exits code 0 with zero errors |
| `npm run lint` | ESLint flat configuration check | Exits code 0 with zero warnings/errors |
| `npx expo-doctor` | Expo SDK 58 dependency & config audit | `20/20 checks passed. No issues detected!` |
| `npx expo export -p android --no-bytecode` | Verifies Metro native bundle compilation | Emits valid `dist` bundle without errors |

---

## 6. Backend REST API Endpoints & Current Status

### Available Endpoints (Phase 2 Backend)
The mobile client currently integrates with these implemented backend routes:
- `POST /api/v1/auth/register` — Multi-role user registration with Nigerian phone/state validation and anti-admin guard.
- `GET /api/v1/auth/me` — Authoritative profile and assigned roles lookup via Bearer JWT.
- `POST /api/v1/payments/initialize` — Mobile checkout initialization (Paystack test mode).
- `POST /api/v1/payments/verify` — Mobile checkout return verification.
- `POST /api/v1/upload/produce-image` — Presigned Supabase Storage upload ticket for produce camera photos.

### Pending Backend Endpoints (Required in Next Phases)
The following REST endpoints are not yet implemented on the `/api/v1/` backend and are listed here for upcoming phases:
1. `GET /api/v1/marketplace/listings` — Browsing and paginated searching of produce listings with filters (category, state, price).
2. `GET /api/v1/marketplace/listings/:id` — Single listing detail view with farmer metadata.
3. `POST /api/v1/orders` — Atomic order placement endpoint for mobile shopping carts.
4. `GET /api/v1/orders` — Order history list for authenticated buyers and farmers.
5. `GET /api/v1/orders/:id` — Single order detail with escrow status.
6. `PATCH /api/v1/profile` — User profile update endpoint (e.g. updating avatar, bio, location).
7. `POST /api/v1/notifications/token` — Push notification device token registration endpoint.
