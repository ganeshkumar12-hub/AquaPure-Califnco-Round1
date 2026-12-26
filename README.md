# AquaPure — Califnco Round 1 Technical Assignment
**Android customer/dealer app · real-time admin console · scheduled AI product posts**

AquaPure is a mock water-treatment storefront built for the Software Developer hiring assignment. Products and product photography are original fictional demo assets, not a real vendor catalog. The repository includes 60 SKUs over 5 categories and 12 realistic AI-generated product-family photos.

## What is implemented

- **Mobile:** Expo React Native Android app with Firebase email/password registration & login, product search and category filters, retail/approved dealer pricing, bulk cart, delivery address and OpenStreetMap picker, Razorpay test checkout, cash-on-delivery fallback, order history, service requests, profile edits, FCM registration, dark mode and product image lightbox.
- **Admin:** React/Vite dashboard with Firebase admin-only access, real-time Firestore listeners, order detail and status management, approve/reject dealers, service desk, catalog.
- **Backend:** Vercel serverless `/api/orders`, Firebase ID-token verification, server-side pricing and quantity validation, Razorpay order creation, HMAC signature and captured-payment verification, trusted Firestore order writes, order notification integration.
- **Automation:** n8n daily 9 AM IST schedule, Gemini caption/hashtags, AI-generated product photography (Hugging Face or optional local inference), signed Cloudinary upload and Instagram publishing (Meta Graph API). Per-day persistent record prevents posting repeatedly.
- **Security:** Firestore rules, admin-only roles, server-only orders, no credentials in repository.

## First run (required live configuration)

Read **[docs/SETUP.md](docs/SETUP.md)**. Complete Firebase setup before deploying the admin app or building the APK. Read **[docs/AUTOMATION.md](docs/AUTOMATION.md)** before running the n8n workflow. Read **[docs/DEMO.md](docs/DEMO.md)** for the mandatory <=3 minute recording.

```
AquaPure/
├── mobile/                 Android Expo app
├── admin/                  Web UI and Vercel serverless order API
│   ├── api/orders.mjs
│   ├── server/
│   └── scripts/
├── automation/             Docker worker and n8n workflow
├── docs/                   Setup, recording, and architecture
├── tests/                  Business logic + Firestore rules integration
├── catalog.json            60 mock products
├── firestore.rules
└── firebase.json
```

## Tests
From the project root:
```bash
npm install
npm test
npm run validate
# Optional Firestore emulator integration tests (requires Java 21+):
npx firebase emulators:exec --only firestore --project demo-aquapure "node tests/firestore-rules.integration.mjs"
```
Build verification:
```bash
cd admin
npm ci
npm run build
cd ../mobile
npm ci
npx expo export --platform android
```
The Expo export builds the Android JavaScript bundle, **not an installable APK**. Build the APK with EAS or local Android tooling as explained in SETUP.

## Important limitations
This source is a functional implementation, not a claim of a completed live submission. Firebase, Vercel, native FCM, the Razorpay test merchant, EmailJS, TextBee, Instagram and the AI providers must be connected by the applicant and tested using authorized test accounts. Provider quotas, account eligibility, API versions and free-tier terms may vary. No real Instagram post, payment, push, SMS, email, APK or hosted admin URL is fabricated. The 12 product-family photos are intentionally reused for variants within each family. WhatsApp Status bonus is not implemented. The test payment flow is deliberately test-only.
