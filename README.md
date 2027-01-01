# Ammaji Fashions — Mobile Application (Android & iOS)

A luxury, ready-to-deploy **React Native (Expo SDK 58 + TypeScript)** mobile app for **Ammaji Fashions**, Visakhapatnam's custom bridal & silk blouse atelier. Connected directly to your existing FastAPI backend (`https://ammaji-backend.onrender.com/api`) with graceful offline/demo fallback.

## Features Built
- **Authentication & Profile**: Sign In (with 2-device session limit + sign-out other devices), 2-step Registration (contact + home address), Forgot Password verification & reset, Edit Profile.
- **Home Storefront**: Auto-playing Campaign Carousel (using your boutique photos + Admin live banners), Direct Order Tracking Bar, Boutique Service Highlights, Quick Lookbook with category & price filters, Fabric Yardage Calculator, FAQ Accordion, and WhatsApp Consultation booking modal.
- **Full Catalogue & Wishlist**: Real-time backend sync (auto-refresh every 30s + pull-to-refresh), search, category chips, price range filters, sorting, Wishlist favorites, and one-tap WhatsApp inquiry per design.
- **Interactive Custom Studio**: Live Front & Back SVG blouse visualizer (`react-native-svg`) with color swatches, front neckline, back cutout, sleeve length, fabric swatches, padded cup support (+₹250), gold zari piping (+₹150), inner lining, and instant price estimate.
- **Checkout & UPI Payment Guard**:
  - Fit method: Load Saved Measurements, Enter New Measurements, or **Send Sample Blouse for Fit**
  - Fabric transit: Self Courier or **Doorstep Pickup & Drop** with time slots
  - Payment: **20% Advance** or **Full Payment** via live UPI QR code (`react-native-qrcode-svg`) & deep-link to GPay/PhonePe/Paytm
  - Protected by navigation guard (`beforeRemove` alert) & 10-minute session timeout screen
  - 12-digit UPI UTR submission + downloadable/shareable **PDF Invoice** (`expo-print` + `expo-sharing`)
- **Order Tracking & My Orders**: Live 8-stage tailoring timeline, copy order ID, retry UTR submission, cancel eligible early orders, download PDF invoice, WhatsApp inquiry, and **Reorder with Same Fit**.
- **Illustrated Measurement Guide**: Visual SVG tape guide + save measurements to profile.
- **Admin Operations Portal**: Verify/Reject UTR, advance orders step-by-step through stitching stages, publish new designs (with **Pixabay photo search** or URL), add categories, and publish live carousel banners.

## Quick Start

```bash
npm install
npx expo start
```

- Press **`a`** to open on your Android Emulator
- Press **`i`** to open on iOS Simulator
- Press **`w`** to open the web preview
- Scan the QR code with **Expo Go** on your physical Android or iPhone

> **Tip**: On the Sign In screen, you can also tap **Demo Customer** or **Admin Mode** to explore every flow immediately even while the Render backend wakes up.

## Environment Variables
Copy `.env.example` to `.env` if you want to override the backend URL or enable live Pixabay search:
```bash
cp .env.example .env
```

## Build & Deploy (Android APK / Play Store AAB / iOS)
```bash
npm install -g eas-cli
eas login

# Shareable Android APK
eas build --platform android --profile preview

# Play Store Production AAB
eas build --platform android --profile production

# iOS Build
eas build --platform ios --profile production
```
