---
sidebar_position: 2
title: Box-Art AI & Supported Brands
---

# Box-Art AI & Supported Brands

Diecast packaging poses unique challenges for ordinary OCR: stylized brand logos, tiny graphical car emblems, multi-line liveries, and dense safety warnings. MyDiecast combines multiple on-device signals to extract clean, accurate metadata.

---

## How Detection Works Offline

1. **Auto-Crop Salience + OCR Union**  
   Before recognition, `boxAutoCrop` normalizes EXIF orientation (`90°` / `180°` / `270°`), models the border background color, computes Sobel edge contrast, and unions the box with ML Kit text block bounds so corner logos and SKUs are preserved while background clutter is removed.

2. **Deterministic SKU & Catalog Code Matching**  
   Even if a stylized logo (like the graphic **MINI GT** emblem or **Pop Race** wordmark) isn't read as plain text, MyDiecast identifies the Model Maker directly from box catalog patterns:
   - `MGT00542-L` -> **MINI GT**
   - `KHMG095` -> **Kaido House** (prioritized automatically on Kaido House x MINI GT boxes)
   - `PR640098` / `PR64-0115` -> **Pop Race**
   - `IN64-...` -> **Inno64**
   - `T64-...` / `T64G-...` -> **Tarmac Works**
   - `LV-N245a` -> **Tomica Limited Vintage**
   - `HKC27` / `FPY86` -> **Hot Wheels**
   - `PA-55...` -> **Para64**
   - `BBR64...` -> **BBR Models**

3. **OCR Typo & Alias Normalization**  
   Common stylized-font misreads and manual typos are automatically canonicalized:
   - `M1N1 GT`, `MINI 6T`, `TSM-MODEL` -> **MINI GT**
   - `P0P RACE`, `POPRACE` -> **Pop Race**
   - `MERCEDEX`, `MERCEDEZ`, `MERCEDES-AMG` -> **Mercedes-Benz**
   - `LAMBORGINI` -> **Lamborghini**

4. **Emblem-Only Car Manufacturer Inference**  
   Many collector boxes display only a graphical badge (such as Ferrari's shield or Mercedes' 3-pointed star) next to the model name. MyDiecast maps **200+ iconic model names** back to their manufacturer automatically:
   - `F40`, `SF90`, `296 GTB`, `488 GT3`, `Daytona SP3` -> **Ferrari**
   - `190E`, `CLK GTR`, `300 SL`, `AMG GT` -> **Mercedes-Benz**
   - `911`, `GT3 RS`, `Carrera GT`, `Taycan`, `963` -> **Porsche**
   - `Skyline`, `GT-R`, `R34`, `Silvia S15`, `Fairlady Z` -> **Nissan**
   - `Supra`, `AE86`, `GR Yaris`, `Chaser` -> **Toyota**

5. **Local TFLite Visual Fallback**  
   If a box or loose car lacks readable maker text, `BoxArtDetectionService` queries your local `MobileNetV2` SQLite vector index to transfer `Model Maker` / `Car Make` from visually matching items in your collection.

---

## Built-In Presets (Plus Custom Entries)

- **36+ Model Makers**: MINI GT, Pop Race, Kaido House, Inno64, Tarmac Works, Tomica, Tomica Limited Vintage, Hot Wheels, Matchbox, Para64, BBR Models, Time Micro, CM Model, LCD Models, PosterCars, Ignition Model, Hobby Japan, PGM, Almost Real, MotorHelix, BM Creations, Sparky, Era Car, Greenlight, Auto World, Johnny Lightning, M2 Machines, Majorette, Kyosho, AUTOart, Schuco, Solido, Bburago, Maisto, CCA, Jada Toys.
- **50+ Car Manufacturers**: Mercedes-Benz, Ferrari, Porsche, Lamborghini, Nissan, Datsun, Toyota, Honda, Acura, Mazda, Subaru, Mitsubishi, BMW, McLaren, Bugatti, Pagani, Koenigsegg, Aston Martin, Audi, Volkswagen, Ford, Shelby, Chevrolet, Dodge, Alfa Romeo, Lancia, Maserati, Bentley, Rolls-Royce, Lotus, Jaguar, Land Rover, Lexus, Infiniti, Cadillac, Jeep, GMC, Pontiac, Plymouth, Renault, Alpine, Peugeot, Citroën, Volvo, Hyundai, Kia, Suzuki, RUF, Rimac, Gordon Murray, De Tomaso.

:::note Custom Makers & Automakers
Any custom Model Maker or Car Manufacturer you type in the searchable picker is saved locally and added to your dropdowns automatically.
:::
