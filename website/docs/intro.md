---
sidebar_position: 1
title: Welcome to MyDiecast
---

# Welcome to MyDiecast

**MyDiecast** is a cross-platform mobile application (Android & iOS) built for scale-model diecast collectors. Every AI feature—box-art auto-cropping, optical character recognition (OCR), brand resolution, and visual similarity matching—runs **100% locally on your phone** with zero cloud dependencies.

---

## Why MyDiecast?

Collectors often own hundreds of `1:64`, `1:43`, and `1:18` models across dozens of diecast makers and real-world automakers. Remembering whether you already own a specific **MINI GT** Porsche livery or **Pop Race** Mercedes-Benz release while browsing a hobby shop can be difficult.

MyDiecast solves this with three core pillars:

### 1. Accurate Collector Data Model
Instead of a single ambiguous "Brand" field, every entry separates:
- **Model Maker**: The diecast manufacturer (`MINI GT`, `Pop Race`, `Kaido House`, `Inno64`, `Tarmac Works`, `Hot Wheels`, `Matchbox`, `Tomica`, `Para64`, `BBR Models`, and custom makers).
- **Car Manufacturer**: The real-world automaker (`Mercedes-Benz`, `Ferrari`, `Porsche`, `Lamborghini`, `Nissan`, `Toyota`, `Honda`, `BMW`, `McLaren`, and custom makes).
- **Car Name / Model**: The specific vehicle and trim (`190E 2.5-16 Evolution II #3`, `F40 Competizione`, `CLK GTR`).
- **Model ID / Box SKU**: Release numbers such as `MGT00542-L`, `PR640098`, `KHMG095`, or `HKC27`, alongside **Scale**, **Year**, **Condition**, **Photo**, and **Notes**.

### 2. Camera-First Cataloging with Auto-Crop
Snap a picture of your box art:
1. MyDiecast **auto-crops** the diecast box out of the desk/shelf background and shows an interactive confirmation frame so you can confirm or adjust the corners.
2. On-device AI extracts the **Model Maker**, **Car Manufacturer**, **Car Name**, **Scale**, and **SKU**, presenting an editable verification dialog before filling out the form.

### 3. Instant Smart Search & Store Companion
- Filter your garage by text, **Model Maker** chips, or **Car Make** chips.
- Scan a box or a loose car in a store to immediately verify whether it is **In Your Collection**—or add it in one tap when you buy it.

---

## Where to Go Next

- **[Build & Install](./getting-started/installation)** — Set up your environment and install MyDiecast on Android or iOS.
- **[Adding & Editing Cars](./guides/adding-cars)** — Learn the box-scanning, auto-crop confirmation, and multi-car haul workflows.
- **[Box-Art AI & Supported Brands](./guides/box-art-ai)** — See how SKU detection, typo normalization, and emblem-only automaker inference work.
- **[Smart Search & Visual Match](./guides/smart-search)** — Search by text, box scan, or TFLite visual similarity.
- **[Backups & Settings](./guides/backups-and-settings)** — Export/import JSON backups and configure themes.
