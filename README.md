# Laoac BMS Mobile

Resident mobile application for the **Laoac Barangay Management System (LBMS)**.

The app gives registered residents secure access to their barangay profile, certificate requests, issued certificate PDFs, announcements, and push notifications from the Laoac BMS web system.

## Project Status

The resident mobile app is functionally complete and has been tested with the deployed Laoac BMS web application.

Completed features include:

- Resident-only authentication
- Persistent Supabase session
- Resident dashboard
- Resident profile
- Certificate request creation
- Certificate request tracking
- Issued certificate PDF generation
- QR verification support
- Barangay announcements
- Expo push notifications
- Push-token registration and storage
- Push-token reactivation on login
- Push-token deactivation on logout
- Certificate Approved notifications
- Certificate Issued / Ready notifications
- Announcement notifications
- Purok-specific announcement targeting
- Notification tap navigation
- Android development build
- EAS build configuration
- Firebase / FCM V1 integration

## Tech Stack

- React Native
- Expo SDK 57
- TypeScript
- Expo Router
- Supabase
- PostgreSQL
- Supabase Auth
- Supabase RPCs
- Expo Notifications
- Firebase Cloud Messaging
- Expo Application Services (EAS)
- Expo Print
- QR Code
- expo-sqlite

## Main Features

### Authentication

Residents sign in using Supabase Auth.

The app checks the authenticated account role and only allows users with:

```text
resident
```

to access the mobile resident portal.

Non-resident roles are rejected and signed out.

### Dashboard

The Dashboard shows:

- Resident name
- Resident number
- Purok
- Household
- Residency status
- Certificate request totals
- Pending certificate count
- Issued certificate count
- Recent certificate requests
- Recent announcements

The dashboard also supports pull-to-refresh and logout.

### Resident Profile

Residents can view their registered barangay information, including:

- Personal information
- Address
- Purok
- Household
- Residency status
- Sector information
- Emergency contact details

### Certificate Requests

Residents can:

- View certificate request history
- Check request status
- Create a new certificate request
- View request numbers
- View certificate numbers for issued requests
- Open issued certificate PDFs

Supported request statuses include:

```text
pending
approved
issued
rejected
cancelled
```

### Issued Certificate PDF

Issued certificates can be opened through the Android print interface.

Residents may save the document as PDF from the native Android print screen.

Generated certificates include:

- Barangay information
- Resident information
- Certificate details
- Certificate number
- Request number
- Issue date
- Verification ID
- QR verification code

The QR code points to the deployed Laoac BMS public certificate verification page.

### Announcements

Residents can view published barangay announcements available to them.

Supported resident-facing audiences include:

- All
- Residents
- Purok-specific

Staff-only announcements are not shown as resident push notifications.

## Push Notifications

The app uses Expo Push Notifications with Firebase Cloud Messaging on Android.

### Push Token Lifecycle

```text
Resident login
→ Expo push token generated
→ token saved/reactivated in Supabase

Resident logout
→ token marked inactive
```

Push tokens are stored in:

```text
resident_push_tokens
```

The mobile app uses authenticated Supabase RPCs to manage its device token.

### Supported Notifications

#### Certificate Approved

```text
Certificate Request Approved
```

Sent when barangay staff changes a certificate request from:

```text
pending → approved
```

#### Certificate Issued

```text
Certificate Ready
```

Sent when barangay staff changes a certificate request from:

```text
approved → issued
```

#### Announcement Published

Residents receive published announcement notifications based on audience targeting.

```text
all       → all eligible active residents
residents → all eligible active residents
purok     → eligible active residents in the selected purok
staff     → no resident push
```

### Notification Navigation

Tapping a push notification opens the relevant mobile screen:

```text
Certificate notification
→ Certificates tab

Announcement notification
→ Announcements tab
```

## Project Structure

```text
laoac-bms-mobile/
├── assets/
│   └── images/
│       └── barangay-logo.png
├── lib/
│   ├── certificate-pdf.ts
│   ├── push-notifications.ts
│   ├── supabase.d.ts
│   ├── supabase.native.ts
│   └── supabase.web.ts
├── src/
│   └── app/
│       ├── _layout.tsx
│       ├── index.tsx
│       ├── new-certificate-request.tsx
│       └── (tabs)/
│           ├── _layout.tsx
│           ├── dashboard.tsx
│           ├── profile.tsx
│           ├── certificates.tsx
│           └── announcements.tsx
├── .env
├── app.json
├── eas.json
├── google-services.json
└── package.json
```

## Supabase Client Setup

The project uses platform-specific Supabase clients.

```text
lib/
├── supabase.d.ts
├── supabase.native.ts
└── supabase.web.ts
```

Use extensionless imports:

```ts
import { supabase } from "../../../lib/supabase"
```

Do not replace the native auth persistence with AsyncStorage.

The native app uses:

```ts
import "expo-sqlite/localStorage/install"
```

for persistent Supabase authentication storage.

## Environment Variables

Create:

```text
.env
```

with:

```env
EXPO_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=YOUR_PUBLISHABLE_KEY
EXPO_PUBLIC_WEB_APP_URL=https://barangay-management-system-chi.vercel.app
```

Never place a Supabase secret/service-role key or Firebase service-account private key in the mobile app.

## Firebase / Android Push Setup

The Android package is:

```text
com.laoac.bms
```

The project uses:

```text
google-services.json
```

in the project root.

The package registered in Firebase must match:

```text
com.laoac.bms
```

FCM V1 credentials are configured through EAS credentials.

Do not commit Firebase Admin SDK/service-account private-key files.

## Local Development

Install dependencies:

```powershell
npm install
```

Start the Expo development server for the custom development build:

```powershell
npx expo start --dev-client
```

If Metro cache becomes stale:

```powershell
npx expo start --dev-client -c
```

The `-c` option should only be used when cache cleanup is needed.

## Development Build

Create an Android development build:

```powershell
npx eas-cli@latest build --platform android --profile development
```

The development APK is used for testing native functionality such as:

- Expo Notifications
- Firebase messaging
- expo-sqlite
- native printing

## Preview Build

Create an installable release-style Android APK:

```powershell
npx eas-cli@latest build --platform android --profile preview
```

This build can be installed and tested without Metro.

## Production Build

Create a production Android build:

```powershell
npx eas-cli@latest build --platform android --profile production
```

Production builds should only be created after the preview build passes final testing.

## App Version

The version is configured in:

```text
app.json
```

Example:

```json
"version": "1.0.1"
```

Suggested versioning:

```text
1.0.0 → first release
1.0.1 → patch / small fixes
1.1.0 → new features
2.0.0 → major release
```

## App Icon and Branding

The Laoac barangay logo is stored at:

```text
assets/images/barangay-logo.png
```

It is used for:

- App icon
- Android adaptive icon
- Splash screen
- In-app branding
- Web favicon where configured

Changing app icons, Firebase native settings, or Expo native plugins requires a new EAS build.

## Important Build Rules

### No EAS rebuild required

Normal TypeScript / React Native changes such as:

- screen UI changes
- navigation logic
- Supabase queries
- push notification response handling
- form validation

normally only require Metro reload.

### EAS rebuild required

Native configuration changes such as:

- `app.json` plugins
- app icon
- splash configuration
- Android package
- `googleServicesFile`
- notification native configuration

require a new EAS build.

## Security Notes

- Only the Supabase publishable key is used in the mobile client.
- Supabase secret/service-role keys must remain server-side.
- Push notifications are sent through Supabase Edge Functions.
- Resident data access is protected by Supabase RLS.
- Resident certificate requests use authenticated RPCs.
- Push-token changes use authenticated RPCs.
- Staff-only actions remain in the web BMS/backend.

## Web BMS Integration

The mobile app works with the deployed Laoac BMS web application:

```text
https://barangay-management-system-chi.vercel.app
```

The web BMS handles:

- Barangay administration
- Certificate approval / issuance
- Announcement publication
- Push-notification triggering
- Public certificate verification

Supabase Edge Functions used by the system include:

```text
notify-certificate-status
notify-announcement
```

## Testing Checklist

Before a release build, verify:

- Resident login
- Session persistence
- Dashboard data
- Resident profile
- New certificate request
- Certificate status updates
- Issued certificate PDF
- Save as PDF / Android print
- Announcements
- Push token saved after login
- Push token deactivated after logout
- Certificate Approved notification
- Certificate Issued notification
- Announcement notification
- Purok-targeted announcement
- Certificate notification opens Certificates
- Announcement notification opens Announcements
- App icon and splash branding
- Preview APK works without Metro

## Current Status

The Laoac BMS resident mobile application is ready for final preview/release testing and ongoing maintenance.

Core resident workflows, certificate handling, PDF generation, announcements, authentication, push notifications, and web BMS integration are complete.
