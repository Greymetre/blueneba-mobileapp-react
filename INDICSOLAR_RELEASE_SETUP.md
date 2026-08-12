# FieldKonnect IndicSolar release setup

This clone is configured with a new native application identity, independent from Blueneba.

## Application identity

- Display name: `FieldKonnect IndicSolar`
- React Native module: `IndicSolar`
- Android application ID: `com.fieldkonnect.indicsolar`
- iOS bundle identifier: `com.fieldkonnect.indicsolar`
- Initial Android version: `1.0` (`versionCode 1`)
- Initial iOS version: `1.0` (`build 1`)
- API base URL: `https://indicsolar.fieldkonnect.io/api/`
- Files base URL: `https://indicsolar.fieldkonnect.io/public/uploads/`

## Required Firebase replacement

The copied Firebase files still reference the Blueneba Firebase project. Before distributing this app, register `com.fieldkonnect.indicsolar` as separate Android and iOS apps in the IndicSolar Firebase project, then replace:

- `android/app/google-services.json`
- `ios/FieldConnect/GoogleService-Info.plist`
- `ios/GoogleService-Info.plist` (or remove this duplicate after confirming the Xcode project uses the target-local file)

Do not ship using the copied Blueneba Firebase credentials.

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
5. Upload `android/app/build/outputs/bundle/release/app-release.aab` to the Play Console app registered as `com.fieldkonnect.indicsolar`.
6. Complete Play Console declarations for background location, camera/photos, notifications, account access, data safety, and privacy policy before production review.

## Apple App Store Connect release

1. Register App ID `com.fieldkonnect.indicsolar` in the Apple Developer portal.
2. Enable Push Notifications and Background Modes as required by the app.
3. Create the App Store Connect app using bundle ID `com.fieldkonnect.indicsolar`.
4. Open `ios/FieldConnect.xcworkspace`; the internal target remains `FieldConnect`, while its product and store-facing name are `FieldKonnect IndicSolar`.
5. Select the organization’s Apple Development Team and enable automatic signing, or install matching development/distribution profiles.
6. Upload the APNs authentication key to the new IndicSolar Firebase project so Firebase Messaging works on iOS.
7. Archive the `FieldConnect` scheme using the `Any iOS Device (arm64)` destination, validate, and distribute through Xcode Organizer.
8. Complete App Store privacy, background-location justification, export-compliance, support URL, privacy-policy URL, screenshots, and review-account details.

## Branding before store submission

The login screen now uses the existing FieldKonnect logo. Replace the Android launcher icons, iOS `AppIcon` asset catalog, and store listing artwork with approved IndicSolar artwork before submission. The application name and launch-screen text are already FieldKonnect IndicSolar.

## Versioning

Increase Android `versionCode` and iOS `CURRENT_PROJECT_VERSION` for every uploaded build. Version codes/build numbers cannot be reused after upload.
