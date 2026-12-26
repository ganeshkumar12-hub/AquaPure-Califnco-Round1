# Architecture and explanation for interview

```text
React Native customer/dealer app
   | Firebase Auth (email/password)
   | Firestore onSnapshot(products, own orders, own service requests)
   | POST authenticated order request / payment verification
   v
Vercel /api/orders ─── Razorpay test API
   | Firebase Admin SDK, trusted price lookup, captured payment check
   | Firestore server-only order write
   | Optional Firebase FCM / EmailJS / TextBee notification
   v
Cloud Firestore ─── real-time onSnapshot ─── React admin console
   users / products / orders / orderDrafts / serviceRequests

n8n scheduled trigger → Node automation worker
   catalog → Gemini caption → AI image generation → Cloudinary
   → IG media container → publish → persist daily result
```

## Collections
- `users/{uid}`: name, email, phone, role (Customer, Dealer, Admin), company, dealerStatus, optional FCM token.
- `products/{sku}`: name, category, variant, pricePaisa, wholesalePricePaisa, imageIndex, active.
- `orders/{id}`: userId, customerName, role, items with server-calculated price and quantity, totalPaisa, address including map coordinates, status, payment status, timestamps, notification result.
- `orderDrafts/{id}`: temporary payment intent and server-authoritative values. No clients can access this collection.
- `serviceRequests/{id}`: owner, service type, preferred date, notes/address and status.

## Explain the most important decisions
- **Single source of truth:** both mobile and admin subscribe to Firestore. The server commits the order once, and both clients receive it without polling or refresh.
- **Firebase rules:** client users can register only a Customer or pending Dealer; they cannot make themselves Admin or approve themselves. Only approved Dealers can order wholesale through backend verification.
- **Payment verification:** the mobile never determines the final price or marks a payment paid. The backend reads actual product docs, creates Razorpay test order, verifies HMAC and checks captured status with provider before writing the final document.
- **Cost:** bundled generated product photos avoid Firebase Storage or third-party product URLs. The map uses OpenStreetMap/Leaflet instead of a credit-card billing setup. Firebase Spark for database/auth, Vercel serverless API rather than creating billable Firebase Cloud Functions.
- **Images:** 12 original AI-generated product-family photographs, reused only for same-family models. 60 mock product names, categories and variants. Daily automation creates a new product visual and caption via configured AI provider.
- **SaaS/admin:** role-based admin, order and service desk workflows, dealers approved separately.
- **Secrets:** public Firebase config is separate from private service account and provider credentials. Backend uses bearer ID tokens, not public anonymous order writes.
- **Limitations:** native test payment should be rehearsed, no production payment/webhook/refund support, no fake notifications, no WhatsApp Status. COD fallback is available for real sync testing. No claims of real-world water purification performance.
