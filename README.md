
# AquaPure - Califnco Round 1 Technical Assignment

## Project Overview

AquaPure is a water purifier e-commerce application developed for the Califnco Software Developer technical assignment. It provides separate customer and dealer experiences, along with a centralized web-based admin dashboard.

## Live Project

- Admin Dashboard: https://aquapure-admin-nu.vercel.app
- GitHub: https://github.com/ganeshkumar12-hub/AquaPure-Califnco-Round1
- Drive Links : 1. https://drive.google.com/file/d/1k1vb_Z0bWgAHmdAdvNQ7dCt8iQ4ES8A4/view?usp=drive_link
                2. https://drive.google.com/file/d/1fbGloSamf2hn2noyc-64egDgLBb_DLrV/view?usp=drive_link

## Implemented and Tested Features

### Customer Mobile Application

- Customer registration and login using Firebase Authentication
- Product catalog containing 60 products across 5 categories
- Product images, search and category filtering
- Shopping cart and quantity management
- Delivery address management
- Cash on Delivery checkout
- Razorpay test payment integration
- Order history and payment status
- Service booking
- Dark mode

### Dealer Module

- Separate dealer registration and login
- Admin-based dealer approval
- Wholesale product pricing
- Bulk product ordering
- Dealer checkout and order history

### Admin Dashboard

- Secure admin login
- Customer and dealer order management
- Dealer approval and rejection functionality
- Order status management
- Service request management
- Firebase Firestore integration
- Live deployment on Vercel

### Backend and Database

- Firebase Authentication
- Cloud Firestore database
- Vercel serverless APIs
- Server-side order validation
- Razorpay payment signature verification
- Role-based access control
- Order synchronization between mobile and admin applications

## Additional Integrations

| Feature | Status |
| --- | --- |
| Razorpay test payments | Successfully tested |
| TextBee SMS | API request successful; delivery not verified |
| Maps and address picker | Implemented; GPS persistence not verified |
| EmailJS | Configured; HTTP 403 unresolved |
| Firebase push notifications | Implemented; remote delivery not tested |
| Gemini AI captions and hashtags | Successfully generated |
| AI product image generation | Incomplete due to hardware and provider limitations |
| n8n scheduling workflow | Source workflow included; live execution not verified |
| Automated Instagram publishing | Incomplete |

## Technology Stack

- Mobile: React Native, Expo, JavaScript
- Admin: React.js, Vite, CSS
- Backend: Node.js, Vercel Serverless Functions
- Database: Firebase Firestore
- Authentication: Firebase Authentication
- Payments: Razorpay Test API
- Maps: OpenStreetMap
- Notifications: EmailJS, TextBee, Firebase Cloud Messaging
- AI and Automation: Gemini API, n8n
- Deployment: Vercel
- Version Control: Git and GitHub

## Project Structure

    AquaPure/
    |-- mobile/       Android mobile application
    |-- admin/        Admin dashboard and backend APIs
    |-- automation/   AI and automation implementation
    |-- docs/         Project documentation
    |-- tests/        Application test files
    |-- catalog.json
    |-- firestore.rules
    |-- firebase.json
    |-- README.md

## Running the Mobile Application

    cd mobile
    npm install
    npx expo start --tunnel

Scan the QR code using a compatible Expo Go Android application.

Firebase configuration and the backend API URL are required.

## Running the Admin Dashboard

    cd admin
    npm install
    npm run dev

Configure the required Firebase environment variables before running the dashboard.

## Documentation

- [Setup Guide](docs/SETUP.md)
- [Architecture](docs/ARCHITECTURE.md)
- [Automation](docs/AUTOMATION.md)
- [Verification](docs/VERIFICATION.md)
- [Demo Guide](docs/DEMO.md)

## Known Limitations

- Razorpay operates in test mode only.
- Remote push notifications require an Expo development build.
- Email delivery remains unresolved.
- SMS delivery to the recipient has not been verified.
- AI image generation could not be completed due to local memory limitations and external provider requirements.
- Automated Instagram publishing has not been completed.
- Product data and images are fictional demonstration assets, with images reused across product variants.
- A standalone Android APK has not been generated.

Private API credentials and service account files are excluded from version control.

## Developer

Seeripi Ganesh Kumar

Developed as part of the Califnco Round 1 Software Developer Technical Assignment.
