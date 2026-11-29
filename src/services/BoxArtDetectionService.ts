import TextRecognition from '@react-native-ml-kit/text-recognition';
import BarcodeScanning from '@react-native-ml-kit/barcode-scanning';
import Fuse from 'fuse.js';
import { Car, WishlistItem, SimilarCarMatch } from '../context/CollectionContext';
import { parseBoxArtRecognition, ParsedDiecastInfo } from '../utils/ocrParser';
import { vectorSearchService } from './VectorSearchService';

export interface BoxArtDetectionResult extends ParsedDiecastInfo {
    /** Source of modelMaker / carMake detection ('ocr' | 'ocr+visual' | 'visual') */
    detectionSource: 'ocr' | 'ocr+visual' | 'visual';
    /** Cars in the user's collection that match or resemble this scan */
    ownedMatches: SimilarCarMatch[];
    /** True if match confidence indicates user owns this car */
    alreadyOwned: boolean;
    /** Matching items from the user's Wishlist ("Hunting / ISO" list) */
    wishlistMatches: WishlistItem[];
}

const tokenizeWords = (text: string): string[] =>
    text
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, ' ')
        .split(/\s+/)
        .filter(t => t.length >= 2);

const scoreRecordTextMatch = (
    parsed: ParsedDiecastInfo,
    rawOcrText: string,
    record: {
        modelMaker?: string;
        carMake?: string;
        model: string;
        modelId?: string;
        barcode?: string;
    }
): number => {
    let bestScore = 0;

    // 0. Exact UPC/EAN Barcode match -> 0.99 instant certainty!
    if (parsed.barcode && record.barcode) {
        const cleanA = parsed.barcode.replace(/\D/g, '');
        const cleanB = record.barcode.replace(/\D/g, '');
        if (cleanA.length >= 8 && cleanA === cleanB) {
            return 0.99;
        }
    }
    if (record.barcode) {
        const cleanRecBc = record.barcode.replace(/\D/g, '');
        const cleanRawDigits = rawOcrText.replace(/\D/g, '');
        if (cleanRecBc.length >= 8 && cleanRawDigits.includes(cleanRecBc)) {
            return 0.99;
        }
    }

    // 1. SKU / Model ID exact or base-code match
    if (parsed.modelId && record.modelId) {
        const cleanA = parsed.modelId.toLowerCase().replace(/[^a-z0-9]/g, '');
        const cleanB = record.modelId.toLowerCase().replace(/[^a-z0-9]/g, '');
        if (cleanA.length >= 4 && cleanB.length >= 4) {
            if (cleanA === cleanB) {
                bestScore = Math.max(bestScore, 0.98);
            } else if (cleanA.startsWith(cleanB) || cleanB.startsWith(cleanA)) {
                bestScore = Math.max(bestScore, 0.92);
            }
        }
    }

    if (record.modelId) {
        const cleanCarSku = record.modelId.toLowerCase().replace(/[^a-z0-9]/g, '');
        const cleanRaw = rawOcrText.toLowerCase().replace(/[^a-z0-9]/g, '');
        if (cleanCarSku.length >= 4 && cleanRaw.includes(cleanCarSku)) {
            bestScore = Math.max(bestScore, 0.95);
        }
    }

    // 2. Token & phrase overlap
    const scanCorpus = [
        rawOcrText,
        parsed.modelMaker !== 'Unknown Maker' ? parsed.modelMaker : '',
        parsed.carMake !== 'Unknown Make' ? parsed.carMake : '',
        parsed.model !== 'Unknown Model' ? parsed.model : '',
    ]
        .join(' ')
        .toLowerCase();

    const scanTokenSet = new Set(tokenizeWords(scanCorpus));
    const modelTokens = tokenizeWords(record.model);

    if (modelTokens.length > 0 && scanTokenSet.size > 0) {
        let matchedModelTokens = 0;
        for (const mt of modelTokens) {
            if (scanTokenSet.has(mt) || scanCorpus.includes(mt)) {
                matchedModelTokens++;
            }
        }
        const modelCoverage = matchedModelTokens / modelTokens.length;

        const makeMatched =
            !!record.carMake &&
            record.carMake !== 'Unknown Make' &&
            (parsed.carMake.toLowerCase() === record.carMake.toLowerCase() ||
                scanCorpus.includes(record.carMake.toLowerCase()));

        const makerMatched =
            !!record.modelMaker &&
            record.modelMaker !== 'Unknown Maker' &&
            record.modelMaker !== 'Any Maker' &&
            (parsed.modelMaker.toLowerCase() === record.modelMaker.toLowerCase() ||
                scanCorpus.includes(record.modelMaker.toLowerCase()));

        if (modelCoverage >= 0.99) {
            const bonus = (makeMatched ? 0.08 : 0) + (makerMatched ? 0.06 : 0);
            bestScore = Math.max(bestScore, Math.min(0.96, 0.8 + bonus));
        } else if (modelCoverage >= 0.6) {
            const base = 0.52 + modelCoverage * 0.25;
            const bonus = (makeMatched ? 0.1 : 0) + (makerMatched ? 0.08 : 0);
            bestScore = Math.max(bestScore, Math.min(0.9, base + bonus));
        } else if (modelCoverage >= 0.4 && (makeMatched || makerMatched)) {
            bestScore = Math.max(bestScore, 0.58 + modelCoverage * 0.2);
        }
    }

    return bestScore;
};

class BoxArtDetectionService {
    async analyzeBoxArt(
        imageUri: string,
        existingCars: Car[],
        wishlist: WishlistItem[] = []
    ): Promise<BoxArtDetectionResult> {
        const [ocrResult, queryVector, nativeBarcodes] = await Promise.all([
            TextRecognition.recognize(imageUri).catch(err => {
                console.warn('BoxArtDetectionService: ML Kit OCR error:', err);
                return { text: '', blocks: [] };
            }),
            vectorSearchService.generateEmbedding(imageUri).catch(err => {
                console.warn('BoxArtDetectionService: TFLite embedding error:', err);
                return null;
            }),
            BarcodeScanning.scan(imageUri).catch(() => []),
        ]);

        const parsed: ParsedDiecastInfo = parseBoxArtRecognition(ocrResult);
        if (!parsed.barcode && Array.isArray(nativeBarcodes) && nativeBarcodes.length > 0) {
            const firstCode = nativeBarcodes.find(b => !!b.value);
            if (firstCode?.value) {
                parsed.barcode = firstCode.value.trim();
            }
        }
        let detectionSource: 'ocr' | 'ocr+visual' | 'visual' = 'ocr';

        let visualMatches: SimilarCarMatch[] = [];
        if (queryVector && existingCars.length > 0) {
            const rawMatches = await vectorSearchService.findSimilar(queryVector, 8);
            visualMatches = rawMatches
                .map(m => {
                    const car = existingCars.find(c => c.id === m.carId);
                    return car ? { car, similarity: m.similarity } : null;
                })
                .filter((item): item is SimilarCarMatch => item !== null);
        }

        const topVisual = visualMatches[0];
        if (topVisual && topVisual.similarity >= 0.66) {
            if (
                parsed.modelMaker === 'Unknown Maker' &&
                topVisual.car.modelMaker &&
                topVisual.car.modelMaker !== 'Unknown Maker'
            ) {
                parsed.modelMaker = topVisual.car.modelMaker;
                parsed.manufacturer = topVisual.car.modelMaker;
                detectionSource = parsed.confidence > 0 ? 'ocr+visual' : 'visual';
            }
            if (
                topVisual.similarity >= 0.7 &&
                parsed.carMake === 'Unknown Make' &&
                topVisual.car.carMake &&
                topVisual.car.carMake !== 'Unknown Make'
            ) {
                parsed.carMake = topVisual.car.carMake;
                parsed.brand = topVisual.car.carMake;
                detectionSource = parsed.confidence > 0 ? 'ocr+visual' : 'visual';
            }
            if (
                topVisual.similarity >= 0.72 &&
                parsed.model === 'Unknown Model' &&
                topVisual.car.model
            ) {
                parsed.model = topVisual.car.model;
                detectionSource = 'visual';
            }
        }

        const textScoreById = new Map<string, number>();
        const visualScoreById = new Map<string, number>();
        const rawOcrText = ocrResult?.text || '';

        for (const car of existingCars) {
            const tScore = scoreRecordTextMatch(parsed, rawOcrText, car);
            if (tScore > 0) {
                textScoreById.set(car.id, tScore);
            }
        }

        if (existingCars.length > 0 && parsed.model !== 'Unknown Model') {
            const indexedDocs = existingCars.map(car => ({
                car,
                composite: `${car.modelMaker} ${car.carMake} ${car.model} ${car.modelId || ''}`,
                makeModel: `${car.carMake} ${car.model}`,
            }));

            const fuse = new Fuse(indexedDocs, {
                keys: [
                    { name: 'makeModel', weight: 0.55 },
                    { name: 'composite', weight: 0.3 },
                    { name: 'car.model', weight: 0.15 },
                ],
                ignoreLocation: true,
                threshold: 0.48,
                includeScore: true,
            });

            const queryStr = [
                parsed.carMake !== 'Unknown Make' ? parsed.carMake : '',
                parsed.model,
            ]
                .filter(Boolean)
                .join(' ');

            const hits = fuse.search(queryStr);
            for (const hit of hits.slice(0, 5)) {
                const fuseSim = 1 - (hit.score ?? 0.5);
                const prev = textScoreById.get(hit.item.car.id) ?? 0;
                if (fuseSim > prev) {
                    textScoreById.set(hit.item.car.id, fuseSim);
                }
            }
        }

        for (const vm of visualMatches) {
            if (vm.similarity >= 0.38) {
                visualScoreById.set(vm.car.id, vm.similarity);
            }
        }

        const allCandidateIds = new Set<string>([
            ...textScoreById.keys(),
            ...visualScoreById.keys(),
        ]);
        const mergedMatches: SimilarCarMatch[] = [];

        for (const carId of allCandidateIds) {
            const car = existingCars.find(c => c.id === carId);
            if (!car) continue;

            const tSim = textScoreById.get(carId) ?? 0;
            const vSim = visualScoreById.get(carId) ?? 0;

            let combined = Math.max(tSim, vSim);
            if (tSim >= 0.42 && vSim >= 0.4) {
                combined = Math.min(0.99, combined + 0.14);
            }

            if (combined >= 0.38) {
                mergedMatches.push({ car, similarity: Number(combined.toFixed(3)) });
            }
        }

        mergedMatches.sort((a, b) => b.similarity - a.similarity);
        const topMatches = mergedMatches.slice(0, 6);
        const alreadyOwned = topMatches.some(m => m.similarity >= 0.6);

        // Check Wishlist matches ("On Your Wishlist!" store alert)
        const wishlistMatches: WishlistItem[] = wishlist.filter(item => {
            const wScore = scoreRecordTextMatch(parsed, rawOcrText, item);
            return wScore >= 0.6;
        });

        return {
            ...parsed,
            detectionSource,
            ownedMatches: topMatches,
            alreadyOwned,
            wishlistMatches,
        };
    }
}

export const boxArtDetectionService = new BoxArtDetectionService();
