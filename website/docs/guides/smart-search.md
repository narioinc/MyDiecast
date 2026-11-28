---
sidebar_position: 3
title: Smart Search & Visual Match
---

# Smart Search & Store Companion

MyDiecast gives you multiple ways to search your collection—at home or while standing in front of a store pegboard.

---

## 1. Quick Home Filtering & Brand Chips

On the **Home** screen, once you have added cars:
- **Collection Summary Bar**: Displays your total **Cars**, unique **Model Makers**, and unique **Car Makes**.
- **Instant Filter Bar**: Type multi-word queries across fields (for example, `mini gt porsche`, `pop race clk`, or `mgt00542`).
- **Filter Chips**: Tap any **Model Maker** chip (e.g., `MINI GT`, `Pop Race`) and/or **Car Make** chip (e.g., `Ferrari`, `Mercedes-Benz`) to slice your collection instantly. Tap **Reset** to clear active chip filters.

---

## 2. Scan Box / Car Ownership Check

Tap the **Magnify-Scan** icon in the top-right of the Home screen to open **Smart Search & Scan**, then tap **Scan Box / Car**:

1. Snap a photo of a diecast box or a loose car and confirm the **Auto-Crop** box.
2. MyDiecast runs **both** local ML Kit OCR and local TensorFlow Lite visual similarity against your collection:
   - **In Your Collection! (Green Banner)**: Displayed when SKU, model/make text tokens, or visual similarity (`>= 60%`) confirms a match. Matching cars from your collection are listed directly underneath with their match percentage.
   - **Closest Matches in Collection (Amber Banner)**: Displayed when partial/similar candidates (`38%–59%`) exist in your garage so you can visually compare liveries or variants.
   - **Not in Your Collection Yet (Blue Banner)**: Displayed when no match is found—complete with a 1-tap **Add This Car to Collection** button that opens `Add New Car` pre-filled with the scanned photo and detected details!

---

## 3. Pure Visual Match (Local TFLite)

Have a loose diecast car on your desk with no packaging?

1. Open **Smart Search & Scan** and tap **Visual Match**.
2. Snap a photo of the car and confirm the auto-crop rectangle.
3. MyDiecast extracts a `MobileNetV2` visual embedding on-device and ranks visually similar cars in your collection using SQLite cosine similarity—completely offline.
