import React, { createContext, useContext, useState, ReactNode, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Buffer } from 'buffer';
import { vectorSearchService, VectorMatch } from '../services/VectorSearchService';
import {
    DEFAULT_MODEL_MAKERS,
    DEFAULT_CAR_MAKES,
    DEFAULT_COLLECTOR_TAGS,
    DEFAULT_STORAGE_LOCATIONS,
    CAR_MAKE_CATALOG,
    resolveCanonicalModelMaker,
    resolveCanonicalCarMake,
} from '../constants/diecastCatalog';
import { createZipArchive, readZipArchive, ZipEntryInput } from '../utils/zipArchive';
import { generateCollectionCsv } from '../utils/csvExport';

export interface Car {
    id: string;
    /** Diecast brand / model maker (e.g., "MINI GT", "Pop Race", "Hot Wheels") */
    modelMaker: string;
    /** Real-world car manufacturer / make (e.g., "Mercedes-Benz", "Ferrari", "Porsche") */
    carMake: string;
    /** Car model / name (e.g., "190E 2.5-16 Evolution II", "F40", "911 GT3 RS") */
    model: string;
    /** Legacy brand alias kept synced for backwards compatibility */
    brand: string;
    scale: string;
    year?: string;
    modelId?: string;
    /** UPC/EAN barcode digits printed on box */
    barcode?: string;
    condition: string;
    /** Number of copies owned (e.g. 1 sealed + 1 loose) */
    quantity: number;
    /** Collector tags such as Chase, STH, Event Exclusive, Wheel Swap */
    tags: string[];
    /** Physical shelf/case/bin location */
    storageLocation?: string;
    /** Optional spend tracking */
    purchasePrice?: number;
    purchaseDate?: string;
    store?: string;
    /** Primary image URI (kept synced with images[0]) */
    imageUrl?: string;
    /** Multi-photo gallery (box art, loose car, baseplate, etc.) */
    images: string[];
    notes?: string;
    addedAt?: string;
}

export interface WishlistItem {
    id: string;
    modelMaker: string;
    carMake: string;
    model: string;
    modelId?: string;
    barcode?: string;
    scale: string;
    targetPrice?: number;
    notes?: string;
    addedAt: string;
}

export type NewCarInput = {
    modelMaker?: string;
    carMake?: string;
    brand?: string;
    model: string;
    scale: string;
    year?: string;
    modelId?: string;
    barcode?: string;
    condition: string;
    quantity?: number;
    tags?: string[];
    storageLocation?: string;
    purchasePrice?: number;
    purchaseDate?: string;
    store?: string;
    imageUrl?: string;
    images?: string[];
    notes?: string;
    addedAt?: string;
};

export type NewWishlistInput = Omit<WishlistItem, 'id' | 'addedAt'> & {
    addedAt?: string;
};

export interface SimilarCarMatch {
    car: Car;
    similarity: number;
}

interface CollectionContextType {
    cars: Car[];
    wishlist: WishlistItem[];
    modelMakers: string[];
    carMakes: string[];
    storageLocations: string[];
    collectorTags: string[];
    /** Backwards-compatible alias */
    brands: string[];
    addCar: (car: NewCarInput) => Promise<Car>;
    removeCar: (id: string) => Promise<void>;
    updateCar: (car: Car) => Promise<void>;
    addWishlistItem: (item: NewWishlistInput) => WishlistItem;
    removeWishlistItem: (id: string) => void;
    addModelMaker: (maker: string) => string;
    addCarMake: (make: string) => string;
    addStorageLocation: (location: string) => string;
    addCollectorTag: (tag: string) => string;
    addBrand: (brand: string) => void;
    shareCollection: () => Promise<void>;
    exportBackupZip: () => Promise<void>;
    exportCsv: () => Promise<void>;
    importCollection: () => Promise<boolean>;
    clearCollection: () => Promise<void>;
    findSimilarCars: (imageUri: string) => Promise<Car[]>;
    findSimilarCarsWithScores: (imageUri: string) => Promise<SimilarCarMatch[]>;
    isLoading: boolean;
}

const CollectionContext = createContext<CollectionContextType | undefined>(undefined);

const CARS_STORAGE_KEY = '@mydiecast_cars';
const WISHLIST_STORAGE_KEY = '@mydiecast_wishlist';
const MAKERS_STORAGE_KEY = '@mydiecast_model_makers';
const MAKES_STORAGE_KEY = '@mydiecast_car_makes';
const LOCATIONS_STORAGE_KEY = '@mydiecast_storage_locations';
const TAGS_STORAGE_KEY = '@mydiecast_collector_tags';
const LEGACY_BRANDS_STORAGE_KEY = '@mydiecast_brands';

const inferMakeFromModelName = (modelText: string): string => {
    const lower = modelText.toLowerCase();
    for (const entry of CAR_MAKE_CATALOG) {
        if (lower.includes(entry.name.toLowerCase())) {
            return entry.name;
        }
        for (const alias of entry.aliases) {
            if (alias.length >= 3 && lower.includes(alias)) {
                return entry.name;
            }
        }
        for (const kw of entry.modelKeywords) {
            if (kw.length >= 3 && lower.includes(kw)) {
                return entry.name;
            }
        }
    }
    return '';
};

export const normalizeCarRecord = (raw: Partial<Car> & { id: string; model: string }): Car => {
    let rawMaker = (raw.modelMaker || '').trim();
    let rawMake = (raw.carMake || '').trim();
    const rawLegacyBrand = (raw.brand || '').trim();

    if (!rawMaker && !rawMake && rawLegacyBrand) {
        const matchedMaker = resolveCanonicalModelMaker(rawLegacyBrand);
        const matchedMake = resolveCanonicalCarMake(rawLegacyBrand);

        if (matchedMaker) {
            rawMaker = matchedMaker;
            rawMake = inferMakeFromModelName(raw.model || '');
        } else if (matchedMake) {
            rawMake = matchedMake;
        } else {
            rawMaker = rawLegacyBrand;
        }
    }

    const canonicalMaker = rawMaker ? resolveCanonicalModelMaker(rawMaker) || rawMaker : '';
    let canonicalMake = rawMake ? resolveCanonicalCarMake(rawMake) || rawMake : '';

    if (!canonicalMake && raw.model) {
        canonicalMake = inferMakeFromModelName(raw.model);
    }

    const finalMaker = canonicalMaker || 'Unknown Maker';
    const finalMake = canonicalMake || 'Unknown Make';
    const legacyBrand = rawLegacyBrand || canonicalMake || canonicalMaker || 'Unknown';

    const mergedImages = Array.from(
        new Set(
            [
                ...(Array.isArray(raw.images) ? raw.images : []),
                ...(raw.imageUrl ? [raw.imageUrl] : []),
            ].filter((u): u is string => typeof u === 'string' && u.trim().length > 0)
        )
    );

    const parsedQty =
        typeof raw.quantity === 'number' && !isNaN(raw.quantity) && raw.quantity >= 1
            ? Math.floor(raw.quantity)
            : 1;

    const parsedPrice =
        typeof raw.purchasePrice === 'number' && !isNaN(raw.purchasePrice) && raw.purchasePrice >= 0
            ? raw.purchasePrice
            : undefined;

    return {
        id: raw.id,
        modelMaker: finalMaker,
        carMake: finalMake,
        model: (raw.model || 'Unknown Model').trim(),
        brand: legacyBrand,
        scale: raw.scale || '1:64',
        year: raw.year,
        modelId: raw.modelId,
        barcode: raw.barcode,
        condition: raw.condition || 'Mint in Box',
        quantity: parsedQty,
        tags: Array.isArray(raw.tags)
            ? Array.from(new Set(raw.tags.map(t => t.trim()).filter(Boolean)))
            : [],
        storageLocation: raw.storageLocation?.trim() || undefined,
        purchasePrice: parsedPrice,
        purchaseDate: raw.purchaseDate?.trim() || undefined,
        store: raw.store?.trim() || undefined,
        imageUrl: mergedImages[0],
        images: mergedImages,
        notes: raw.notes,
        addedAt: raw.addedAt,
    };
};

export const CollectionProvider = ({ children }: { children: ReactNode }) => {
    const [cars, setCars] = useState<Car[]>([]);
    const [wishlist, setWishlist] = useState<WishlistItem[]>([]);
    const [modelMakers, setModelMakers] = useState<string[]>(DEFAULT_MODEL_MAKERS);
    const [carMakes, setCarMakes] = useState<string[]>(DEFAULT_CAR_MAKES);
    const [storageLocations, setStorageLocations] = useState<string[]>(DEFAULT_STORAGE_LOCATIONS);
    const [collectorTags, setCollectorTags] = useState<string[]>(DEFAULT_COLLECTOR_TAGS);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        const loadData = async () => {
            try {
                await vectorSearchService.init();

                const [
                    storedCars,
                    storedWishlist,
                    storedMakers,
                    storedMakes,
                    storedLocations,
                    storedTags,
                    legacyBrands,
                ] = await Promise.all([
                    AsyncStorage.getItem(CARS_STORAGE_KEY),
                    AsyncStorage.getItem(WISHLIST_STORAGE_KEY),
                    AsyncStorage.getItem(MAKERS_STORAGE_KEY),
                    AsyncStorage.getItem(MAKES_STORAGE_KEY),
                    AsyncStorage.getItem(LOCATIONS_STORAGE_KEY),
                    AsyncStorage.getItem(TAGS_STORAGE_KEY),
                    AsyncStorage.getItem(LEGACY_BRANDS_STORAGE_KEY),
                ]);

                if (storedCars) {
                    const parsedCars = JSON.parse(storedCars);
                    if (Array.isArray(parsedCars)) {
                        const normalizedList = parsedCars.map((c: any) => normalizeCarRecord(c));
                        setCars(normalizedList);

                        // Lazily backfill missing TFLite embeddings for stored cars with photos
                        Promise.resolve().then(async () => {
                            for (const c of normalizedList) {
                                if (!c.images || c.images.length === 0) continue;
                                const exists = await vectorSearchService.hasEmbedding?.(c.id);
                                if (!exists) {
                                    if (vectorSearchService.storeEmbeddingsForCar) {
                                        await vectorSearchService.storeEmbeddingsForCar(
                                            c.id,
                                            c.images
                                        );
                                    } else {
                                        const vec = await vectorSearchService.generateEmbedding(
                                            c.images[0]
                                        );
                                        if (vec) {
                                            await vectorSearchService.storeEmbedding(c.id, vec);
                                        }
                                    }
                                }
                            }
                        });
                    }
                }

                if (storedWishlist) {
                    const parsedWish = JSON.parse(storedWishlist);
                    if (Array.isArray(parsedWish)) {
                        setWishlist(parsedWish);
                    }
                }

                const customMakers: string[] = storedMakers ? JSON.parse(storedMakers) : [];
                const customMakes: string[] = storedMakes ? JSON.parse(storedMakes) : [];
                const customLocs: string[] = storedLocations ? JSON.parse(storedLocations) : [];
                const customTags: string[] = storedTags ? JSON.parse(storedTags) : [];

                if (legacyBrands) {
                    const parsedLegacy: string[] = JSON.parse(legacyBrands);
                    for (const item of parsedLegacy) {
                        if (resolveCanonicalModelMaker(item)) {
                            customMakers.push(resolveCanonicalModelMaker(item)!);
                        } else if (resolveCanonicalCarMake(item)) {
                            customMakes.push(resolveCanonicalCarMake(item)!);
                        } else if (item) {
                            customMakers.push(item);
                        }
                    }
                }

                setModelMakers(Array.from(new Set([...DEFAULT_MODEL_MAKERS, ...customMakers])));
                setCarMakes(Array.from(new Set([...DEFAULT_CAR_MAKES, ...customMakes])));
                setStorageLocations(
                    Array.from(new Set([...DEFAULT_STORAGE_LOCATIONS, ...customLocs]))
                );
                setCollectorTags(Array.from(new Set([...DEFAULT_COLLECTOR_TAGS, ...customTags])));
            } catch (e) {
                console.error('Failed to load data from storage', e);
            } finally {
                setIsLoading(false);
            }
        };

        loadData();
    }, []);

    useEffect(() => {
        if (!isLoading) {
            AsyncStorage.setItem(CARS_STORAGE_KEY, JSON.stringify(cars));
        }
    }, [cars, isLoading]);

    useEffect(() => {
        if (!isLoading) {
            AsyncStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(wishlist));
        }
    }, [wishlist, isLoading]);

    useEffect(() => {
        if (!isLoading) {
            const customMakers = modelMakers.filter(m => !DEFAULT_MODEL_MAKERS.includes(m));
            AsyncStorage.setItem(MAKERS_STORAGE_KEY, JSON.stringify(customMakers));
        }
    }, [modelMakers, isLoading]);

    useEffect(() => {
        if (!isLoading) {
            const customMakes = carMakes.filter(m => !DEFAULT_CAR_MAKES.includes(m));
            AsyncStorage.setItem(MAKES_STORAGE_KEY, JSON.stringify(customMakes));
        }
    }, [carMakes, isLoading]);

    useEffect(() => {
        if (!isLoading) {
            const customLocs = storageLocations.filter(
                l => !DEFAULT_STORAGE_LOCATIONS.includes(l)
            );
            AsyncStorage.setItem(LOCATIONS_STORAGE_KEY, JSON.stringify(customLocs));
        }
    }, [storageLocations, isLoading]);

    useEffect(() => {
        if (!isLoading) {
            const customTags = collectorTags.filter(t => !DEFAULT_COLLECTOR_TAGS.includes(t));
            AsyncStorage.setItem(TAGS_STORAGE_KEY, JSON.stringify(customTags));
        }
    }, [collectorTags, isLoading]);

    const addModelMaker = (newMaker: string): string => {
        const trimmed = newMaker.trim();
        if (!trimmed) return '';
        const canonical = resolveCanonicalModelMaker(trimmed) || trimmed;
        if (!modelMakers.includes(canonical)) {
            setModelMakers(prev => [...prev, canonical].sort());
        }
        return canonical;
    };

    const addCarMake = (newMake: string): string => {
        const trimmed = newMake.trim();
        if (!trimmed) return '';
        const canonical = resolveCanonicalCarMake(trimmed) || trimmed;
        if (!carMakes.includes(canonical)) {
            setCarMakes(prev => [...prev, canonical].sort());
        }
        return canonical;
    };

    const addStorageLocation = (location: string): string => {
        const trimmed = location.trim();
        if (!trimmed) return '';
        if (!storageLocations.includes(trimmed)) {
            setStorageLocations(prev => [...prev, trimmed].sort());
        }
        return trimmed;
    };

    const addCollectorTag = (tag: string): string => {
        const trimmed = tag.trim();
        if (!trimmed) return '';
        if (!collectorTags.includes(trimmed)) {
            setCollectorTags(prev => [...prev, trimmed]);
        }
        return trimmed;
    };

    const addBrand = (brand: string) => {
        if (!brand) return;
        if (resolveCanonicalModelMaker(brand)) {
            addModelMaker(brand);
        } else {
            addCarMake(brand);
        }
    };

    const addCar = async (carInput: NewCarInput): Promise<Car> => {
        const id = Math.random().toString(36).substring(2, 11);
        const newCar = normalizeCarRecord({
            ...carInput,
            id,
            addedAt: carInput.addedAt || new Date().toISOString(),
        });

        if (newCar.modelMaker && newCar.modelMaker !== 'Unknown Maker') {
            addModelMaker(newCar.modelMaker);
        }
        if (newCar.carMake && newCar.carMake !== 'Unknown Make') {
            addCarMake(newCar.carMake);
        }
        if (newCar.storageLocation) {
            addStorageLocation(newCar.storageLocation);
        }
        for (const tag of newCar.tags) {
            addCollectorTag(tag);
        }

        setCars(prevCars => [newCar, ...prevCars]);

        if (newCar.images.length > 0) {
            try {
                if (newCar.images.length > 1 && vectorSearchService.storeEmbeddingsForCar) {
                    await vectorSearchService.storeEmbeddingsForCar(id, newCar.images);
                } else {
                    const vector = await vectorSearchService.generateEmbedding(newCar.images[0]);
                    if (vector) {
                        await vectorSearchService.storeEmbedding(id, vector);
                    }
                }
            } catch (e) {
                console.error('AddCar embedding failed:', e);
            }
        }

        return newCar;
    };

    const removeCar = async (id: string) => {
        setCars(prevCars => prevCars.filter(car => car.id !== id));
        await vectorSearchService.removeEmbedding(id);
    };

    const updateCar = async (updatedInput: Car) => {
        const normalized = normalizeCarRecord(updatedInput);
        const oldCar = cars.find(c => c.id === normalized.id);

        if (normalized.modelMaker && normalized.modelMaker !== 'Unknown Maker') {
            addModelMaker(normalized.modelMaker);
        }
        if (normalized.carMake && normalized.carMake !== 'Unknown Make') {
            addCarMake(normalized.carMake);
        }
        if (normalized.storageLocation) {
            addStorageLocation(normalized.storageLocation);
        }
        for (const tag of normalized.tags) {
            addCollectorTag(tag);
        }

        setCars(prevCars => prevCars.map(car => (car.id === normalized.id ? normalized : car)));

        const oldImgsKey = (oldCar?.images || []).join('|');
        const newImgsKey = normalized.images.join('|');
        if (normalized.images.length > 0 && newImgsKey !== oldImgsKey) {
            try {
                if (normalized.images.length > 1 && vectorSearchService.storeEmbeddingsForCar) {
                    await vectorSearchService.storeEmbeddingsForCar(
                        normalized.id,
                        normalized.images
                    );
                } else {
                    const vector = await vectorSearchService.generateEmbedding(
                        normalized.images[0]
                    );
                    if (vector) {
                        await vectorSearchService.storeEmbedding(normalized.id, vector);
                    }
                }
            } catch (e) {
                console.error('UpdateCar embedding failed:', e);
            }
        }
    };

    const addWishlistItem = (input: NewWishlistInput): WishlistItem => {
        const item: WishlistItem = {
            id: Math.random().toString(36).substring(2, 11),
            modelMaker:
                resolveCanonicalModelMaker(input.modelMaker) ||
                input.modelMaker.trim() ||
                'Any Maker',
            carMake:
                resolveCanonicalCarMake(input.carMake) || input.carMake.trim() || 'Unknown Make',
            model: input.model.trim(),
            modelId: input.modelId?.trim() || undefined,
            barcode: input.barcode?.trim() || undefined,
            scale: input.scale || '1:64',
            targetPrice: input.targetPrice,
            notes: input.notes?.trim() || undefined,
            addedAt: input.addedAt || new Date().toISOString(),
        };
        setWishlist(prev => [item, ...prev]);
        return item;
    };

    const removeWishlistItem = (id: string) => {
        setWishlist(prev => prev.filter(w => w.id !== id));
    };

    const findSimilarCarsWithScores = async (imageUri: string): Promise<SimilarCarMatch[]> => {
        try {
            const queryVector = await vectorSearchService.generateEmbedding(imageUri);
            if (!queryVector) return [];

            const matches: VectorMatch[] = await vectorSearchService.findSimilar(queryVector, 8);
            return matches
                .filter(match => match.similarity >= 0.35)
                .map(match => {
                    const car = cars.find(c => c.id === match.carId);
                    return car ? { car, similarity: match.similarity } : null;
                })
                .filter((item): item is SimilarCarMatch => item !== null);
        } catch (e) {
            console.error('findSimilarCarsWithScores failed:', e);
            return [];
        }
    };

    const findSimilarCars = async (imageUri: string): Promise<Car[]> => {
        const scored = await findSimilarCarsWithScores(imageUri);
        return scored.map(s => s.car);
    };

    const buildBackupPayload = (carsToExport: Car[]) => ({
        version: 3,
        exportedAt: new Date().toISOString(),
        cars: carsToExport,
        wishlist,
        customModelMakers: modelMakers.filter(m => !DEFAULT_MODEL_MAKERS.includes(m)),
        customCarMakes: carMakes.filter(m => !DEFAULT_CAR_MAKES.includes(m)),
        customStorageLocations: storageLocations.filter(
            l => !DEFAULT_STORAGE_LOCATIONS.includes(l)
        ),
        customCollectorTags: collectorTags.filter(t => !DEFAULT_COLLECTOR_TAGS.includes(t)),
    });

    const shareCollection = async () => {
        const RNFS = require('react-native-fs');
        const Share = require('react-native-share').default;

        const collectionData = buildBackupPayload(cars);
        const jsonPath = `${RNFS.TemporaryDirectoryPath}/MyDiecast_Collection.json`;

        try {
            await RNFS.writeFile(jsonPath, JSON.stringify(collectionData, null, 2), 'utf8');
            await Share.open({
                url: `file://${jsonPath}`,
                type: 'application/json',
                title: 'Share MyDiecast Collection',
                message: 'Here is my diecast car collection!',
                failOnCancel: false,
            });
        } catch (error) {
            console.error('Sharing failed', error);
        }
    };

    const exportBackupZip = async () => {
        const RNFS = require('react-native-fs');
        const Share = require('react-native-share').default;

        try {
            const zipEntries: ZipEntryInput[] = [];
            const portableCars: Car[] = [];

            for (const car of cars) {
                const portableImages: string[] = [];
                for (let idx = 0; idx < car.images.length; idx++) {
                    const uri = car.images[idx];
                    const cleanPath = uri.replace(/^file:\/\//, '');
                    try {
                        const base64 = await RNFS.readFile(cleanPath, 'base64');
                        const entryName = `photos/${car.id}_${idx}.jpg`;
                        zipEntries.push({
                            name: entryName,
                            data: Buffer.from(base64, 'base64'),
                        });
                        portableImages.push(entryName);
                    } catch {
                        // Skip missing local photo file without failing backup
                    }
                }
                portableCars.push({
                    ...car,
                    images: portableImages,
                    imageUrl: portableImages[0],
                });
            }

            const manifest = buildBackupPayload(portableCars);
            zipEntries.unshift({
                name: 'collection.json',
                data: Buffer.from(JSON.stringify(manifest, null, 2), 'utf8'),
            });

            const zipBuf = createZipArchive(zipEntries);
            const zipPath = `${RNFS.TemporaryDirectoryPath}/MyDiecast_FullBackup.zip`;
            await RNFS.writeFile(zipPath, zipBuf.toString('base64'), 'base64');

            await Share.open({
                url: `file://${zipPath}`,
                type: 'application/zip',
                title: 'Export MyDiecast Full Backup (with Photos)',
                message: 'MyDiecast complete collection & photo backup',
                failOnCancel: false,
            });
        } catch (error) {
            console.error('ZIP backup export failed', error);
        }
    };

    const exportCsv = async () => {
        const RNFS = require('react-native-fs');
        const Share = require('react-native-share').default;

        try {
            const csv = generateCollectionCsv(cars);
            const csvPath = `${RNFS.TemporaryDirectoryPath}/MyDiecast_Collection.csv`;
            await RNFS.writeFile(csvPath, csv, 'utf8');

            await Share.open({
                url: `file://${csvPath}`,
                type: 'text/csv',
                title: 'Export MyDiecast Spreadsheet (CSV)',
                message: 'MyDiecast collection spreadsheet',
                failOnCancel: false,
            });
        } catch (error) {
            console.error('CSV export failed', error);
        }
    };

    const applyImportedManifest = (importedData: any) => {
        const normalizedCars: Car[] = importedData.cars.map((c: any) =>
            normalizeCarRecord({
                ...c,
                id: c.id || Math.random().toString(36).substring(2, 11),
            })
        );
        setCars(normalizedCars);

        if (Array.isArray(importedData.wishlist)) {
            setWishlist(importedData.wishlist);
        }

        const importedMakers = [
            ...(importedData.customModelMakers || []),
            ...(importedData.customBrands || []),
            ...normalizedCars.map(c => c.modelMaker).filter(m => m && m !== 'Unknown Maker'),
        ];
        const importedMakes = [
            ...(importedData.customCarMakes || []),
            ...normalizedCars.map(c => c.carMake).filter(m => m && m !== 'Unknown Make'),
        ];
        const importedLocs = [
            ...(importedData.customStorageLocations || []),
            ...normalizedCars.map(c => c.storageLocation).filter(Boolean),
        ];
        const importedTags = [
            ...(importedData.customCollectorTags || []),
            ...normalizedCars.flatMap(c => c.tags || []),
        ];

        setModelMakers(Array.from(new Set([...DEFAULT_MODEL_MAKERS, ...importedMakers])));
        setCarMakes(Array.from(new Set([...DEFAULT_CAR_MAKES, ...importedMakes])));
        setStorageLocations(
            Array.from(new Set([...DEFAULT_STORAGE_LOCATIONS, ...importedLocs]))
        );
        setCollectorTags(Array.from(new Set([...DEFAULT_COLLECTOR_TAGS, ...importedTags])));
    };

    const importCollection = async () => {
        const { pick } = require('@react-native-documents/picker');
        const RNFS = require('react-native-fs');

        try {
            const [result] = await pick({
                type: ['application/json', 'application/zip', 'application/octet-stream'],
            });

            if (result && result.uri) {
                const isZip =
                    (result.name || '').toLowerCase().endsWith('.zip') ||
                    (result.type || '').toLowerCase().includes('zip');

                if (isZip) {
                    const base64Zip = await RNFS.readFile(result.uri, 'base64');
                    const entries = readZipArchive(Buffer.from(base64Zip, 'base64'));
                    const manifestEntry = entries.find(e => e.name === 'collection.json');
                    if (!manifestEntry) return false;

                    const importedData = JSON.parse(manifestEntry.data.toString('utf8'));
                    if (!importedData.cars || !Array.isArray(importedData.cars)) return false;

                    const photosDir = `${RNFS.DocumentDirectoryPath || RNFS.TemporaryDirectoryPath}/mydiecast_photos`;
                    if (RNFS.mkdir) {
                        await RNFS.mkdir(photosDir).catch(() => {});
                    }

                    const entryMap = new Map(entries.map(e => [e.name, e.data]));
                    const restoredCars = [];
                    for (const rawCar of importedData.cars) {
                        const rawImgs: string[] = Array.isArray(rawCar.images)
                            ? rawCar.images
                            : rawCar.imageUrl
                            ? [rawCar.imageUrl]
                            : [];
                        const restoredUris: string[] = [];
                        for (let i = 0; i < rawImgs.length; i++) {
                            const photoData = entryMap.get(rawImgs[i]);
                            if (photoData) {
                                const destPath = `${photosDir}/${rawCar.id || Date.now()}_${i}.jpg`;
                                await RNFS.writeFile(destPath, photoData.toString('base64'), 'base64');
                                restoredUris.push(`file://${destPath}`);
                            }
                        }
                        restoredCars.push({
                            ...rawCar,
                            images: restoredUris,
                            imageUrl: restoredUris[0],
                        });
                    }
                    applyImportedManifest({ ...importedData, cars: restoredCars });
                    return true;
                }

                const content = await RNFS.readFile(result.uri, 'utf8');
                const importedData = JSON.parse(content);
                if (importedData.cars && Array.isArray(importedData.cars)) {
                    applyImportedManifest(importedData);
                    return true;
                }
            }
        } catch (error: any) {
            if (error.code !== 'DOCUMENT_PICKER_CANCELED') {
                console.error('Import failed', error);
            }
        }
        return false;
    };

    const clearCollection = async () => {
        setCars([]);
        setWishlist([]);
        setModelMakers(DEFAULT_MODEL_MAKERS);
        setCarMakes(DEFAULT_CAR_MAKES);
        setStorageLocations(DEFAULT_STORAGE_LOCATIONS);
        setCollectorTags(DEFAULT_COLLECTOR_TAGS);
        await Promise.all([
            AsyncStorage.removeItem(CARS_STORAGE_KEY),
            AsyncStorage.removeItem(WISHLIST_STORAGE_KEY),
            AsyncStorage.removeItem(MAKERS_STORAGE_KEY),
            AsyncStorage.removeItem(MAKES_STORAGE_KEY),
            AsyncStorage.removeItem(LOCATIONS_STORAGE_KEY),
            AsyncStorage.removeItem(TAGS_STORAGE_KEY),
            AsyncStorage.removeItem(LEGACY_BRANDS_STORAGE_KEY),
            vectorSearchService.clearAllEmbeddings(),
        ]);
    };

    return (
        <CollectionContext.Provider
            value={{
                cars,
                wishlist,
                modelMakers,
                carMakes,
                storageLocations,
                collectorTags,
                brands: carMakes,
                addCar,
                removeCar,
                updateCar,
                addWishlistItem,
                removeWishlistItem,
                addModelMaker,
                addCarMake,
                addStorageLocation,
                addCollectorTag,
                addBrand,
                shareCollection,
                exportBackupZip,
                exportCsv,
                importCollection,
                clearCollection,
                findSimilarCars,
                findSimilarCarsWithScores,
                isLoading,
            }}
        >
            {children}
        </CollectionContext.Provider>
    );
};

export const useCollection = () => {
    const context = useContext(CollectionContext);
    if (context === undefined) {
        throw new Error('useCollection must be used within a CollectionProvider');
    }
    return context;
};
