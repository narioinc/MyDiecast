---
sidebar_position: 1
title: Building & Installing
---

# Building & Installing MyDiecast

Follow this guide to build and install **MyDiecast** from source on your Android or iOS device.

---

## Prerequisites

| Requirement | Version / Details |
| :--- | :--- |
| **Node.js** | `v22.11.0` or newer |
| **Java Development Kit (JDK)** | **JDK 17 LTS** (Temurin 17 or Corretto 17 recommended for Android Gradle & NDK CMake tasks) |
| **Android SDK** | Android SDK Platform `36`, Build-Tools `36.0.0`, NDK `27.x`, CMake `3.22.1` |
| **iOS (macOS only)** | Xcode `15+` & CocoaPods |

:::tip Bundled TFLite Model
Ensure `assets/mobilenet_v2.tflite` (`~13.3 MB`) is present in the repository before building. Metro is pre-configured in `metro.config.js` to bundle `.tflite` assets automatically.
:::

---

## 1. Clone & Install Node Packages

```bash
git clone https://github.com/narioinc/MyDiecast.git
cd MyDiecast
npm install
```

---

## 2. Running on Android (Physical Phone or Emulator)

### Connect Your Android Phone
1. On your phone, enable **Settings -> Developer options -> USB debugging**.
2. Plug your phone into your computer via USB and run:
   ```bash
   adb devices -l
   ```
3. Tap **Allow** on the *"Allow USB debugging?"* prompt on your phone screen so the status changes from `unauthorized` to `device`.

### Configure Android SDK Path
Set `ANDROID_HOME` in your shell or create `android/local.properties`:

```properties title="android/local.properties"
sdk.dir=/path/to/your/Android/Sdk
```

### Start Metro & Launch the App
Open two terminals in the project root:

```bash title="Terminal 1 — Start Metro Bundler"
npm start
```

```bash title="Terminal 2 — Build & Install on Android"
npm run android
```

Alternatively, you can build and install the APK directly via Gradle (ensuring `JAVA_HOME` points to JDK 17):

```bash
cd android
./gradlew assembleDebug
adb install -r app/build/outputs/apk/debug/app-debug.apk
adb reverse tcp:8081 tcp:8081
```

---

## 3. Running on iOS (macOS)

Install native CocoaPods dependencies and launch via React Native CLI:

```bash
cd ios
pod install
cd ..
npm run ios
```

---

## 4. Running Tests & Code Quality Checks

```bash
# Run all Jest unit and UI tests
npm test

# Run ESLint across the codebase
npm run lint

# Run TypeScript compiler check
npx tsc --noEmit
```
