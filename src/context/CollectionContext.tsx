import React, { createContext, useContext, useState, ReactNode, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { vectorSearchService, VectorMatch } from '../services/VectorSearchService';
import {
    DEFAULT_MODEL_MAKERS,
    DEFAULT_CAR_MAKES,
    CAR_MAKE_CATALOG,
    resolveCanonicalModelMaker,
    resolveCanonicalCarMake,
} from '../constants/diecastCatalog';

export interface Car {
    id: string;
    /** Diecast brand / model maker (e.g., "MINI GT", "Pop Race", "Hot Wheels") */
    modelMaker: string;
    /** Real-world car manufacturer / make (e.g., "Mercedes-Benz", "Ferrari", "Porsche") */
    carMake: string;
    /** Car model / name (e.g., "190E 2.5-16 Evolution II", "F40", "911 GT3 RS") */
    model: string;
    /** Legacy brand alias kept synced for backwards compatibility with imports/tests */
    brand: string;
    scale: string;
    year?: string;
    modelId?: string;
    condition: string;
    imageUrl?: string;
    notes?: string;
    addedAt?: string;
}

export type NewCarInput = {
    modelMaker?: string;
    carMake?: string;
    brand?: string;
    model: string;
    scale: string;
    year?: string;
    modelId?: string;
    condition: string;
    imageUrl?: string;
    notes?: string;
    addedAt?: string;
};

export interface SimilarCarMatch {
    car: Car;
    similarity: number;
}

interface CollectionContextType {
    cars: Car[];
    modelMakers: string[];
    carMakes: string[];
    /** Backwards-compatible alias for carMakes / legacy brands */
    brands: string[];
    addCar: (car: NewCarInput) => Promise<Car>;
    removeCar: (id: string) => Promise<void>;
    updateCar: (car: Car) => Promise<void>;
    addModelMaker: (maker: string) => string;
    addCarMake: (make: string) => string;
    addBrand: (brand: string) => void;
    shareCollection: () => Promise<void>;
    importCollection: () => Promise<boolean>;
    clearCollection: () => Promise<void>;
    findSimilarCars: (imageUri: string) => Promise<Car[]>;
    findSimilarCarsWithScores: (imageUri: string) => Promise<SimilarCarMatch[]>;
    isLoading: boolean;
}

const CollectionContext = createContext<CollectionContextType | undefined>(undefined);

const CARS_STORAGE_KEY = '@mydiecast_cars';
const MAKERS_STORAGE_KEY = '@mydiecast_model_makers';
const MAKES_STORAGE_KEY = '@mydiecast_car_makes';
const LEGACY_BRANDS_STORAGE_KEY = '@mydiecast_brands';

/**
 * Infers carMake from a model string when migrating legacy records that only stored modelMaker in `brand`.
 */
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

/**
 * Normalizes any incoming or legacy stored car object so `modelMaker`, `carMake`, `model`, and `brand`
 * are always populated consistently and canonicalized (e.g., "mercedex" -> "Mercedes-Benz", "minigt" -> "MINI GT").
 */
export const normalizeCarRecord = (raw: Partial<Car> & { id: string; model: string }): Car => {
    let rawMaker = (raw.modelMaker || '').trim();
    let rawMake = (raw.carMake || '').trim();
    const rawLegacyBrand = (raw.brand || '').trim();

    // Migrate legacy single `brand` field intelligently if new fields are absent
    if (!rawMaker && !rawMake && rawLegacyBrand) {
        const matchedMaker = resolveCanonicalModelMaker(rawLegacyBrand);
        const matchedMake = resolveCanonicalCarMake(rawLegacyBrand);

        if (matchedMaker) {
            rawMaker = matchedMaker;
            rawMake = inferMakeFromModelName(raw.model || '');
        } else if (matchedMake) {
            rawMake = matchedMake;
        } else {
            // Preserve custom value in modelMaker or carMake
            rawMaker = rawLegacyBrand;
        }
    }

    const canonicalMaker = rawMaker ? (resolveCanonicalModelMaker(rawMaker) || rawMaker) : '';
    let canonicalMake = rawMake ? (resolveCanonicalCarMake(rawMake) || rawMake) : '';

    if (!canonicalMake && raw.model) {
        canonicalMake = inferMakeFromModelName(raw.model);
    }

    const finalMaker = canonicalMaker || 'Unknown Maker';
    const finalMake = canonicalMake || 'Unknown Make';
    const legacyBrand = rawLegacyBrand || (canonicalMake || canonicalMaker || 'Unknown');

    return {
        id: raw.id,
        modelMaker: finalMaker,
        carMake: finalMake,
        model: (raw.model || 'Unknown Model').trim(),
        brand: legacyBrand,
        scale: raw.scale || '1:64',
        year: raw.year,
        modelId: raw.modelId,
        condition: raw.condition || 'Mint in Box',
        imageUrl: raw.imageUrl,
        notes: raw.notes,
        addedAt: raw.addedAt,
    };
};

export const CollectionProvider = ({ children }: { children: ReactNode }) => {
    const [cars, setCars] = useState<Car[]>([]);
    const [modelMakers, setModelMakers] = useState<string[]>(DEFAULT_MODEL_MAKERS);
    const [carMakes, setCarMakes] = useState<string[]>(DEFAULT_CAR_MAKES);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        const loadData = async () => {
            try {
                await vectorSearchService.init();

                const [storedCars, storedMakers, storedMakes, legacyBrands] = await Promise.all([
                    AsyncStorage.getItem(CARS_STORAGE_KEY),
                    AsyncStorage.getItem(MAKERS_STORAGE_KEY),
                    AsyncStorage.getItem(MAKES_STORAGE_KEY),
                    AsyncStorage.getItem(LEGACY_BRANDS_STORAGE_KEY),
                ]);

                if (storedCars) {
                    const parsedCars = JSON.parse(storedCars);
                    if (Array.isArray(parsedCars)) {
                        const normalizedList = parsedCars.map((c: any) => normalizeCarRecord(c));
                        setCars(normalizedList);

                        // Lazily backfill missing TFLite embeddings for any stored cars with photos
                        Promise.resolve().then(async () => {
                            for (const c of normalizedList) {
                                if (!c.imageUrl) continue;
                                const exists = await vectorSearchService.hasEmbedding?.(c.id);
                                if (!exists) {
                                    const vec = await vectorSearchService.generateEmbedding(
                                        c.imageUrl
                                    );
                                    if (vec) {
                                        await vectorSearchService.storeEmbedding(c.id, vec);
                                    }
                                }
                            }
                        });
                    }
                }

                const customMakers: string[] = storedMakers ? JSON.parse(storedMakers) : [];
                const customMakes: string[] = storedMakes ? JSON.parse(storedMakes) : [];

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

        setCars(prevCars => [newCar, ...prevCars]);

        if (newCar.imageUrl) {
            try {
                const vector = await vectorSearchService.generateEmbedding(newCar.imageUrl);
                if (vector) {
                    await vectorSearchService.storeEmbedding(id, vector);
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

        setCars(prevCars => prevCars.map(car => (car.id === normalized.id ? normalized : car)));

        if (normalized.imageUrl && normalized.imageUrl !== oldCar?.imageUrl) {
            try {
                const vector = await vectorSearchService.generateEmbedding(normalized.imageUrl);
                if (vector) {
                    await vectorSearchService.storeEmbedding(normalized.id, vector);
                }
            } catch (e) {
                console.error('UpdateCar embedding failed:', e);
            }
        }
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

    const shareCollection = async () => {
        const RNFS = require('react-native-fs');
        const Share = require('react-native-share').default;

        const collectionData = {
            version: 2,
            exportedAt: new Date().toISOString(),
            cars,
            customModelMakers: modelMakers.filter(m => !DEFAULT_MODEL_MAKERS.includes(m)),
            customCarMakes: carMakes.filter(m => !DEFAULT_CAR_MAKES.includes(m)),
        };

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

    const importCollection = async () => {
        const { pick } = require('@react-native-documents/picker');
        const RNFS = require('react-native-fs');

        try {
            const [result] = await pick({
                type: ['application/json'],
            });

            if (result && result.uri) {
                const content = await RNFS.readFile(result.uri, 'utf8');
                const importedData = JSON.parse(content);

                if (importedData.cars && Array.isArray(importedData.cars)) {
                    const normalizedCars: Car[] = importedData.cars.map((c: any) =>
                        normalizeCarRecord({
                            ...c,
                            id: c.id || Math.random().toString(36).substring(2, 11),
                        })
                    );
                    setCars(normalizedCars);

                    const importedMakers = [
                        ...(importedData.customModelMakers || []),
                        ...(importedData.customBrands || []),
                        ...normalizedCars.map(c => c.modelMaker).filter(m => m && m !== 'Unknown Maker'),
                    ];
                    const importedMakes = [
                        ...(importedData.customCarMakes || []),
                        ...normalizedCars.map(c => c.carMake).filter(m => m && m !== 'Unknown Make'),
                    ];

                    setModelMakers(Array.from(new Set([...DEFAULT_MODEL_MAKERS, ...importedMakers])));
                    setCarMakes(Array.from(new Set([...DEFAULT_CAR_MAKES, ...importedMakes])));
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
        setModelMakers(DEFAULT_MODEL_MAKERS);
        setCarMakes(DEFAULT_CAR_MAKES);
        await Promise.all([
            AsyncStorage.removeItem(CARS_STORAGE_KEY),
            AsyncStorage.removeItem(MAKERS_STORAGE_KEY),
            AsyncStorage.removeItem(MAKES_STORAGE_KEY),
            AsyncStorage.removeItem(LEGACY_BRANDS_STORAGE_KEY),
            vectorSearchService.clearAllEmbeddings(),
        ]);
    };

    return (
        <CollectionContext.Provider
            value={{
                cars,
                modelMakers,
                carMakes,
                brands: carMakes,
                addCar,
                removeCar,
                updateCar,
                addModelMaker,
                addCarMake,
                addBrand,
                shareCollection,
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
