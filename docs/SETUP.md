# AquaPure setup — Windows / Android / Vercel

Do these steps in order. All services must use your own test accounts. Keep the Firebase project on the Spark plan; never enable billing just for this assignment. Do not add secrets to Git or share service account keys with the recruiter.

## 1. Prerequisites
- Node.js LTS 22+; Git; a physical Android phone.
- A Google account and Firebase project. Expo account for an EAS APK (or local Android Studio/SDK). Vercel account. Razorpay test-mode credentials.
- Optional Docker Desktop for n8n automation. A Meta developer account and authorized professional Instagram test account.

## 2. Create Firebase project
1. Open <https://console.firebase.google.com/> → Add project → choose a unique name e.g. `aquapure-ganesh`. Stay on Spark.
2. Build → Authentication → Get started → Sign-in method → Email/Password → Enable.
3. Build → Firestore Database → Create database. Select your chosen location and **production mode**, not open test rules. This code supplies custom rules.
4. Project overview → Add app → **Web**. Register `AquaPure Web`. Copy the Firebase configuration values (apiKey, authDomain, projectId, appId, messagingSenderId).
5. Add **Android** app with package `com.ganesh.aquapure`. Download `google-services.json` into the `mobile/` folder (not Git). This enables native Android FCM.
6. Project Settings → Service accounts → Generate new private key. Store it privately, outside Git. Use it only for server scripts and in the Vercel secret. Do not paste the private key into chat or public forms.
7. Install CLI and deploy security rules from the project ROOT:
   ```powershell
   npx firebase-tools login
   npx firebase-tools deploy --only firestore:rules --project YOUR_PROJECT_ID
   ```
   Verify in Firestore → Rules.

## 3. Prepare admin environment and seed database
Open PowerShell in `AquaPure/admin`:
```powershell
npm ci
Copy-Item .env.example .env.local
```
Edit **admin/.env.local** using your Firebase Web values. For service account JSON, store a one-line JSON object wrapped in single quotes:
```
VITE_FIREBASE_API_KEY=your_public_web_api_key
VITE_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your-project
VITE_FIREBASE_APP_ID=your_web_app_id
VITE_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
FIREBASE_SERVICE_ACCOUNT_JSON='{"type":"service_account",...}'
```
Do not use the `VITE_` prefix for PRIVATE credentials. Convert the downloaded file to compact JSON locally using PowerShell:
```powershell
$serviceJson = Get-Content -Raw "C:/private/firebase-service-account.json" | ConvertFrom-Json | ConvertTo-Json -Compress
```
Insert the compact string (with its escaped newlines in the private key) into `.env.local`, then seed products and create admin:
```powershell
node --env-file=.env.local scripts/seed.mjs
$env:ADMIN_EMAIL="your-admin-test-email@example.com"
$env:ADMIN_PASSWORD="choose-a-strong-private-password"
node --env-file=.env.local scripts/create-admin.mjs
```
Verify `products` contains 60 docs and the Admin profile exists in `users`. The Admin password and service account are not submitted. Test accounts can be created separately as needed.

## 4. Razorpay test payment
1. Log into Razorpay Dashboard → switch to **Test Mode**.
2. Generate test keys. Add `RAZORPAY_KEY_ID=rzp_test_...` and `RAZORPAY_KEY_SECRET` in server-only Vercel environment. Do not use a live key.
3. Enable auto capture for test payments where available. The backend deliberately rejects payments that are not captured.
4. For the demo, follow the current official test card and mock checkout guidance: <https://razorpay.com/docs/payments/payment-gateway/web-integration/standard/integration-steps/>.
5. This implementation uses Razorpay's standard checkout inside the Android WebView. Rehearse on your actual Android phone; if the SDK or test merchant rejects the WebView, use the COD fallback to test mandatory database synchronization but do not claim Razorpay successfully worked until it has been tested.

## 5. Deploy admin + backend to Vercel
Option A (recommended): push the repo to your own GitHub repository. Vercel → Add New → Project → Import repo → set Root Directory to `admin` → framework Vite, build `npm run build`, output directory `dist`. Add the env variables below before deploying.
- Public build vars: `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_APP_ID`, `VITE_FIREBASE_MESSAGING_SENDER_ID`.
- Server only: `FIREBASE_SERVICE_ACCOUNT_JSON`, `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, optional notification credentials.
- Set `FIREBASE_SERVICE_ACCOUNT_JSON` as the compact JSON object **without surrounding shell quotes** in Vercel UI.
- Disable any deployment protection that would block mobile API calls or use the production deployment domain. The admin itself still requires Firebase Admin authentication.

Option B: from `admin/`, set the environment variables in Vercel dashboard after project creation:
```powershell
npx vercel login
npx vercel --prod
```
Confirm the resulting production URL opens, and sign in with your admin test account. Redeploy after changing VITE variables.

## 6. Configure and run the Android app
```powershell
cd ../mobile
npm ci
Copy-Item .env.example .env
```
Populate the same **public Web Firebase configuration**:
```
EXPO_PUBLIC_FIREBASE_API_KEY=...
EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN=...
EXPO_PUBLIC_FIREBASE_PROJECT_ID=...
EXPO_PUBLIC_FIREBASE_APP_ID=...
EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=...
EXPO_PUBLIC_API_BASE_URL=https://your-admin-deployment.vercel.app
```
Native FCM uses the Android `google-services.json` from the same Firebase project. Do not set Admin credentials or Razorpay secrets in the mobile app.

To run a quick app development preview:
```powershell
npx expo start --clear
```
Expo SDK 53 may require a matching Expo Go client; remote push does not work in Expo Go for Android SDK 53+. Use a native build for the final recording.
Build an installable APK with EAS (free allowance and queue subject to current availability):
```powershell
npx eas-cli login
npx eas-cli build:configure
npx eas-cli build --platform android --profile preview
```
When EAS asks to create/link a project, select your account. Ensure the Android google-services file is included in the build (see the EAS file environment docs if ignored); do not commit it to a public repo. For a local Android Studio build, run `npx expo prebuild` and build from the generated Android Gradle project. Download and install the resulting APK. Expo export alone is not an APK.

## 7. Notifications
- **FCM:** after installing a native build on a physical Android phone, sign in and open Profile → Enable push notifications. Verify your profile's `fcmToken` in Firestore. The backend sends direct FCM messages through Firebase Admin. Enable Android notification permission.
- **EmailJS**: create an email service and template with `to_email`, `to_name`, `order_id`, `message`. Set `EMAILJS_SERVICE_ID`, `EMAILJS_TEMPLATE_ID`, `EMAILJS_PUBLIC_KEY` and (when required) `EMAILJS_PRIVATE_KEY` in Vercel server env. Check provider security settings for server API calls.
- **TextBee**: install their Android gateway on an authorized test device, register it with your account and add `TEXTBEE_DEVICE_ID`, `TEXTBEE_API_KEY` in server env. Verify allowed SMS usage; your carrier may charge SMS. Use only a number you own or have consent to test. This implementation expects TextBee's `/api/v1/gateway/devices/{id}/send-sms` API; confirm current documentation and adjust `admin/server/notifications.mjs` if needed.
- Unconfigured integrations report "not configured"; send failures report "failed". Order placement is not dependent on notification delivery.

## 8. Verify real synchronization
1. Register a customer account from app.
2. Open admin dashboard in a browser and Firestore console side by side.
3. Add an item, set address/map point, place an actual test order. Check same visible ID in mobile history, admin table without refresh, and `orders/{id}` in Firestore.
4. Register a separate dealer. Try ordering while pending (must not work). Admin approves; app profile updates automatically; wholesale price and bulk ordering unlock. Order at least 5 units per SKU.
5. Book a service, check admin service desk, change status and verify app sees it.
6. Complete the automation setup (AUTOMATION.md) and rehearse recording (DEMO.md).

## References
- Firebase Security Rules: <https://firebase.google.com/docs/firestore/security/get-started>
- Firestore free quota: <https://firebase.google.com/docs/firestore/pricing>
- Expo native FCM: <https://docs.expo.dev/push-notifications/sending-notifications-custom/>
- Razorpay test integration: <https://razorpay.com/docs/payments/payment-gateway/web-integration/standard/integration-steps>
- Vercel: <https://vercel.com/docs>
