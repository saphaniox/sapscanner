# Verification and remaining acceptance work

Backend smoke tests cover health, auth and monetization. AI controller tests cover malformed input, provider response handling and per-account limits using a mocked provider. They do not incur AI charges.

Checkout is not implemented (AccountView explicitly displays Checkout coming soon). AdMob is a placeholder, not a native ad SDK integration. AI requires backend provider configuration; live billing and AI calls have not been tested. OCR language data is downloaded on first use. The Android native project is generated in frontend/android. Android dependency installation succeeded using Windows trusted CA certificates. Debug APK build succeeded (assembleDebug). Output: frontend/android/app/build/outputs/apk/debug/app-debug.apk. Physical device testing and release signing remain outstanding.

Before release, run npm run android:setup, set the backend URL, run npm run android:sync and complete the physical device checklist in ANDROID.md. Web camera, PDF rendering and exports also require interactive browser acceptance testing. Passing builds and API smoke tests alone do not establish full functionality.
