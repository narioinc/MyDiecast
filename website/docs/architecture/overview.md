---
sidebar_position: 1
title: Architecture & Local AI Pipeline
---

# Architecture & Local AI Pipeline

MyDiecast is built with **React Native 0.84** (New Architecture / Fabric enabled), **TypeScript**, **React Native Paper (MD3)**, **Google ML Kit Text Recognition**, **react-native-fast-tflite**, and **op-sqlite**.

---

## High-Level Pipeline

```mermaid
flowchart TD
    Cam["Camera / Gallery Photo"] --> Crop["boxAutoCrop.ts\nEXIF Upright + Salience + OCR Frame Union"]
    Crop --> Modal["AutoCropConfirmModal.tsx\nInteractive User Confirmation"]
    Modal --> Detect["BoxArtDetectionService.ts"]
    Detect --> OCR["ML Kit Text Recognition\nocrParser.ts + diecastCatalog.ts"]
    Detect --> TFL["Fast TFLite (MobileNetV2)\nVectorSearchService.ts + SQLite"]
    OCR --> Merge["Multi-Modal Fusion\nMaker + Car Make + Car Name + SKU + Ownership"]
    TFL --> Merge
    Merge --> Store["CollectionContext.tsx\nAsyncStorage + mydiecast_vectors.db"]
```

---

## Core Modules

| File | Responsibility |
| :--- | :--- |
| `src/constants/diecastCatalog.ts` | Canonical catalog of 36+ Model Makers (with SKU regexes & aliases) and 50+ Car Manufacturers (with typo aliases & 200+ iconic model keywords). |
| `src/utils/boxAutoCrop.ts` | Reads JPEG EXIF orientation (`0x0112`), rotates pixels upright, computes `80x80` border-contrast + Sobel edge salience, unions with ML Kit text frames, and crops confirmed rectangles. |
| `src/utils/ocrParser.ts` | Spatial line-height scoring, packaging noise filtering, SKU detection, car-make prefix stripping, and model-to-automaker inference. |
| `src/services/VectorSearchService.ts` | Loads `assets/mobilenet_v2.tflite` via JSI (`react-native-fast-tflite`), runs `224x224` normalized RGB inference, stores float32 BLOBs in `mydiecast_vectors.db`, and computes cosine similarity. |
| `src/services/BoxArtDetectionService.ts` | Orchestrates parallel OCR + TFLite inference, visual maker fallback, token/phrase coverage scoring, `Fuse.js` composite matching, and multi-modal ownership synergy. |
| `src/context/CollectionContext.tsx` | Manages persistent `Car` state, custom `modelMakers` and `carMakes`, legacy migration, JSON import/export, and lazy startup backfilling of missing vector embeddings. |

---

## Car Record Schema

```ts
export interface Car {
  id: string;
  modelMaker: string;   // e.g., "MINI GT", "Pop Race", "Hot Wheels"
  carMake: string;      // e.g., "Mercedes-Benz", "Ferrari", "Porsche"
  model: string;        // e.g., "190E 2.5-16 Evolution II #3", "F40 Competizione"
  brand: string;        // Legacy alias synced for backwards compatibility
  scale: string;        // e.g., "1:64"
  year?: string;
  modelId?: string;     // e.g., "MGT00542-L", "PR640098"
  condition: string;    // e.g., "Mint in Box"
  imageUrl?: string;
  notes?: string;
  addedAt?: string;
}
```
