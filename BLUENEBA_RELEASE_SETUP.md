# Blueneba release setup

This clone is configured as a new application, independent from FieldKonnect Duke.

## Application identity

- Display name: `Blueneba`
- Android application ID: `com.blueneba.app`
- iOS bundle identifier: `com.blueneba.app`
- Initial Android version: `1.0` (`versionCode 1`)
- Initial iOS version: `1.0` (`build 1`)
- Firebase project: `blueneba-c1ea9`
- API base URL: `https://blueneba.fieldkonnect.io/api/`
- Files base URL: `https://blueneba.fieldkonnect.io/public/uploads/`

## Install dependencies

```sh
npm install
cd ios
bundle install
bundle exec pod install
cd ..
```

## Android Play Console release

1. Create a new private upload keystore. Never reuse or commit the Duke key.
2. Copy `android/keystore.properties.example` to `android/keystore.properties` and fill in the private values.
3. Put the keystore in `android/app/`. Both files are ignored by Git.
4. Build with `cd android && ./gradlew bundleRelease`.
5. Upload `android/app/build/outputs/bundle/release/app-release.aab` to the Play Console app registered as `com.blueneba.app`.
6. Complete Play Console declarations for background location, camera/photos, notifications, account access, data safety, and privacy policy before production review.

## Apple App Store Connect release

1. Register App ID `com.blueneba.app` in the Apple Developer portal.
2. Enable Push Notifications and Background Modes as required by the app.
3. Create the App Store Connect app using bundle ID `com.blueneba.app`.
4. Open `ios/FieldConnect.xcworkspace`; the internal target remains `FieldConnect`, while its product and store-facing name are `Blueneba`.
5. Select the organization’s Apple Development Team and enable automatic signing, or install matching development/distribution profiles.
6. Upload the APNs authentication key to Firebase project `blueneba-c1ea9` so Firebase Messaging works on iOS.
7. Archive the `FieldConnect` scheme using the `Any iOS Device (arm64)` destination, validate, and distribute through Xcode Organizer.
8. Complete App Store privacy, background-location justification, export-compliance, support URL, privacy-policy URL, screenshots, and review-account details.

## Branding before store submission

The clone retains the original image assets because no Blueneba logo/icon artwork was supplied. Replace the in-app logo images, Android launcher icons, iOS `AppIcon` asset catalog, and store listing artwork with approved Blueneba assets before submission. The application name and launch-screen text are already Blueneba.

## Versioning

Increase Android `versionCode` and iOS `CURRENT_PROJECT_VERSION` for every uploaded build. Version codes/build numbers cannot be reused after upload.
