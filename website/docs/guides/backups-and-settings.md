---
sidebar_position: 4
title: Backups, Import/Export & Themes
---

# Backups, Import/Export & Themes

MyDiecast follows a strict **local-first** design: your collection data never leaves your phone unless you explicitly export or share it.

---

## Exporting & Backing Up Your Collection

1. Tap the **Menu (☰)** icon in the top-left of the Home screen to open the navigation drawer.
2. Tap **Export (Save as JSON)** or **Share Collection**.
3. Choose where to save or send `MyDiecast_Collection.json` (local files, Google Drive, iCloud Drive, email, or messaging apps).

The exported JSON file includes:
- All car records (`modelMaker`, `carMake`, `model`, `modelId`, `scale`, `year`, `condition`, `notes`, `addedAt`)
- Your custom **Model Makers** and custom **Car Manufacturers**

---

## Importing / Restoring a Collection

1. Open the **Menu (☰)** drawer (or go to **Settings -> Data Management**).
2. Tap **Import Collection** and select your `.json` backup file.
3. MyDiecast automatically normalizes both current (`v2`) backups and legacy (`v1` single-`brand`) JSON files, migrating makers and automakers cleanly.

---

## Appearance & Dark Mode

Open **Menu (☰) -> Settings**:
- Choose between **Light**, **Dark**, or **Auto** (follows your device's system color scheme), styled with Material Design 3 surfaces and contrast tokens.

---

## Clearing Local Data

Under **Settings -> Data Management -> Clear Database**, you can permanently wipe all local car records, custom brands, and SQLite vector embeddings after confirming the prompt.
