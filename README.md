<p align="center">
  <img src="assets/github_banner.jpg" alt="MyDiecast — Sunset Highway Banner" width="100%" />
</p>

<h1 align="center">MyDiecast</h1>

<p align="center">
  <strong>A privacy-first, offline AI collection manager for diecast scale-model enthusiasts.</strong><br/>
  Built with React Native, on-device ML Kit OCR & Live Barcode Scanning, and TensorFlow Lite visual search.
</p>

---

## Overview

**MyDiecast** helps collectors catalog, search, and verify their diecast scale-model cars (`1:64`, `1:43`, `1:24`, `1:18`, and more) completely offline on Android and iOS.

Unlike generic inventory apps that lump everything into a single "brand" field, MyDiecast separates and accurately tracks:
- **Model Maker** — the diecast manufacturer (e.g., `MINI GT`, `Pop Race`, `Kaido House`, `Inno64`, `Tarmac Works`, `Hot Wheels`, `Matchbox`, `Tomica`, `BBR Models`, `Para64`).
- **Car Manufacturer** — the real-world automaker (e.g., `Mercedes-Benz`, `Ferrari`, `Porsche`, `Lamborghini`, `Nissan`, `Toyota`, `BMW`, `McLaren`).
- **Car Name / Model** — the specific vehicle and trim/livery (e.g., `190E 2.5-16 Evolution II #3`, `F40 Competizione`, `CLK GTR`).
- **Model ID / Box SKU** — catalog codes such as `MGT00542-L`, `PR640098`, `KHMG095`, or `HKC27`.

---

## Key Features

### 1. Auto-Crop & Local Box-Art AI Detection
- **Automatic Box Cropping with Confirmation**: Snap a photo of any diecast box or car and MyDiecast automatically detects the foreground box boundaries (fusing background contrast, edge salience, and OCR text bounds) and opens an interactive confirmation screen where you can fine-tune corners or confirm in one tap.
- **36+ Model Makers & 50+ Car Manufacturers**: Recognizes box art, SKUs, and stylized typography (auto-correcting common OCR/user typos such as `M1N1 GT` -> `MINI GT` or `mercedex` -> `Mercedes-Benz`).
- **Emblem-Only Automaker Inference**: Even when a box only displays a graphical automaker crest (such as Ferrari's Prancing Horse or Mercedes' star) alongside a model name like `F40` or `CLK GTR`, MyDiecast infers the car manufacturer automatically.
- **Duplicate Ownership Alert**: Warns you immediately during scanning if the car is already in your collection.

### 2. Multi-Modal Smart Search & Store Companion
- **Instant Fuzzy Text & Chip Filtering**: Filter your collection by Model Maker (`MINI GT`, `Pop Race`, etc.), Car Make (`Ferrari`, `Porsche`, etc.), Car Name, SKU, or personal notes.
- **Scan Box / Car in Stores**: Point your camera at a box or loose car while shopping to check if you already own it—and tap **Add This Car to Collection** to pre-fill a new entry if you buy it.
- **On-Device Visual Match**: Uses a bundled `MobileNetV2` TensorFlow Lite model (`assets/mobilenet_v2.tflite`) and local SQLite cosine similarity to find visually similar castings and box art without internet access.

### 3. Rapid Haul Entry & Data Portability
- **Save & Add Next Car**: Coming home with multiple pickups? Save a car and immediately start the next one while retaining your active Model Maker and Scale.
- **100% Local Privacy & JSON Backups**: Zero cloud accounts, servers, or analytics. Export/share your entire collection as a portable `.json` file and import it on any device.
- **Material Design 3 UI**: Clean Light, Dark, and System-auto themes with full-screen pinch-to-zoom photo inspection.

---

## Getting Started (Build from Source)

### Prerequisites
- **Node.js**: `>= 22.11.0`
- **JDK**: **JDK 17 LTS** recommended for Android Gradle / NDK / CMake builds (e.g., Temurin 17 or Corretto 17)
- **Android Development**:
  - Android Studio & Android SDK (Compile/Target SDK `36`, Build Tools `36.0.0`, NDK `27.x`, CMake `3.22.1`)
  - `ANDROID_HOME` environment variable set (e.g., `$HOME/Android/Sdk` on Linux, `$HOME/Library/Android/sdk` on macOS, or `%LOCALAPPDATA%\Android\Sdk` on Windows)
- **iOS Development (macOS only)**:
  - Xcode 15+ and CocoaPods (`gem install cocoapods` or `bundle install`)

### 1. Clone & Install Dependencies

```bash
git clone https://github.com/narioinc/MyDiecast.git
cd MyDiecast
npm install
```

Verify that the bundled local AI model is present at `assets/mobilenet_v2.tflite` (~13.3 MB).

### 2. Build & Run on Android

1. Enable **Developer Options -> USB Debugging** on your Android phone and connect it via USB (or start an Android Emulator), then verify with `adb devices` and tap **Allow** on the device prompt.
2. Ensure `JAVA_HOME` points to JDK 17 and `ANDROID_HOME` points to your Android SDK:

```bash
# Start Metro bundler in terminal 1
npm start

# Build & install onto connected Android device/emulator in terminal 2
npm run android
```

To build a standalone debug APK directly with Gradle:

```bash
cd android
./gradlew assembleDebug
adb install -r app/build/outputs/apk/debug/app-debug.apk
adb reverse tcp:8081 tcp:8081
```

### 3. Build & Run on iOS (macOS)

```bash
cd ios && pod install && cd ..
npm run ios
```

---

## Using the App

1. **Add Your First Car**:
   - Tap the **+ Add Car** button on the Home screen.
   - Tap **Scan Box** (camera) or **From Gallery**.
   - Review the auto-detected crop rectangle (drag any corner handle if needed) and tap **Confirm Crop**.
   - In the **Box Art Detected** dialog, review or adjust the **Model Maker** (e.g., `MINI GT`, `Pop Race`), **Car Manufacturer** (e.g., `Mercedes-Benz`, `Ferrari`), **Car Name**, **Scale**, and **Model ID / SKU**, or tap any extracted text chip to set the Car Name, then tap **Apply Details**.
   - Tap **Add to Collection** (or **Save & Add Next Car** when cataloging multiple purchases).
2. **Search & Check Ownership**:
   - Tap the **Search** icon in the top bar (or use the Home screen filter bar & brand chips).
   - Type any combination of maker, make, model, or SKU—or tap **Scan Box / Car** or **Visual Match** to search by camera.
3. **Edit, Inspect, or Back Up**:
   - Tap any car card to view full details, edit fields (pencil icon), or delete.
   - Tap any car thumbnail to open the full-screen pinch-to-zoom viewer.
   - Open the **Side Menu (☰)** to **Share / Export JSON**, **Import Collection**, or switch **Light / Dark / Auto** themes in **Settings**.

---

## Documentation Site (Docusaurus)

Full user and architecture documentation is located in [`website/`](./website). To preview or build the docs site locally:

```bash
cd website
npm install
npm start       # Starts local docs server at http://localhost:3000
npm run build   # Builds static production docs into website/build
```

---

## Running Tests & Linter

```bash
npm test              # Runs Jest unit & component test suites
npm run lint          # Runs ESLint
npx tsc --noEmit      # Runs TypeScript type checking
```

---

## License

Released under the [MIT License](./LICENSE.txt).
