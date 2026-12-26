# Mandatory submission recording — 2:40 target / 3:00 absolute max
Use a physical Android phone and screen mirror (e.g. Android Studio mirroring or scrcpy), admin browser and Firestore Console. Use a dedicated test Firebase project containing only demonstration data. Blur/omit tokens, private keys, passwords, phone numbers, real contact info and account identifiers that should not be public. Record the entire synchronization segment live without refresh, cuts or speed changes.

## Rehearsal (before recording)
- Pre-register customer and pending dealer. Enable FCM notification permission and confirm server credentials, SMS and email if configured.
- Open admin and Firestore console, ideally position all three in a single desktop recording.
- Clear the cart and check catalog seed count.
- Configure Razorpay test mode and rehearse capture. Use exclusively test card values from official Razorpay test docs.
- Prepare an activated automation and real scheduled execution with the published Instagram test account post.
- Confirm the live system works over your phone's network and Vercel production URL.

## Suggested sequence
| Time | Show |
|---|---|
| 0:00–0:10 | Phone, admin and Firestore arranged side by side; explain Firebase is the shared database. |
| 0:10–0:30 | Customer login; scroll/search catalog; open product, zoom and toggle dark mode. |
| 0:30–0:50 | Add to cart, address and select delivery point on map. |
| 0:50–1:15 | Pay using Razorpay test checkout; show captured order confirmation ID. |
| 1:15–1:35 | **Uncut live sync:** show order in mobile, admin auto-updated without refreshing, matching Firestore document. Hold each ~5 seconds. |
| 1:35–1:45 | Real notification arrivals: email/SMS/push if working. |
| 1:45–2:15 | Approve pending dealer in admin; sign into dealer account and show wholesale pricing, bulk order and order history. |
| 2:15–2:30 | Show service booking and admin service desk update. |
| 2:30–2:42 | Show n8n schedule and successful scheduled execution; Instagram post and generated caption/hashtags. |
| 2:42–2:50 | Close with GitHub, Vercel and APK links. |
Keep total <=3 minutes. Never cut or speed the sync segment.

## Submission checklist
- [ ] Android APK (test on physical phone, not just Expo JS export)
- [ ] Source repository (no secrets)
- [ ] Live admin Vercel URL
- [ ] Temporary test customer/dealer/admin login instructions (separate from personal accounts; share carefully through submission form only)
- [ ] n8n workflow JSON and actual Instagram test post link
- [ ] 2:40–3:00 viewable demo recording
- [ ] Google Drive links set to Anyone with the link can view
- [ ] Official Round 1 form filled by applicant

Do not submit mock screenshots or claim untested integrations scored successfully.
