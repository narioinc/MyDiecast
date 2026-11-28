import TextRecognition from '@react-native-ml-kit/text-recognition';
import Fuse from 'fuse.js';
import { Car, SimilarCarMatch } from '../context/CollectionContext';
import { parseBoxArtRecognition, ParsedDiecastInfo } from '../utils/ocrParser';
import { vectorSearchService } from './VectorSearchService';

export interface BoxArtDetectionResult extends ParsedDiecastInfo {
    /** Source of modelMaker / carMake detection ('ocr' | 'ocr+visual' | 'visual') */
    detectionSource: 'ocr' | 'ocr+visual' | 'visual';
    /** Cars in the user's collection that match or resemble this scan */
    ownedMatches: SimilarCarMatch[];
    /** True if match confidence indicates user owns this car */
    alreadyOwned: boolean;
}

const tokenizeWords = (text: string): string[] =>
    text
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, ' ')
        .split(/\s+/)
        .filter(t => t.length >= 2);

/**
 * Computes how strongly a collection car matches the OCR-parsed info + raw OCR text.
 * Avoids Fuse.js's short-field penalty when multi-word queries span maker + make + model.
 */
const scoreCollectionTextMatch = (
    parsed: ParsedDiecastInfo,
    rawOcrText: string,
    car: Car
): number => {
    let bestScore = 0;

    // 1. SKU / Model ID exact or base-code match (e.g., MGT00542 vs MGT00542-L, PR64-0098 vs PR640098)
    if (parsed.modelId && car.modelId) {
        const cleanA = parsed.modelId.toLowerCase().replace(/[^a-z0-9]/g, '');
        const cleanB = car.modelId.toLowerCase().replace(/[^a-z0-9]/g, '');
        if (cleanA.length >= 4 && cleanB.length >= 4) {
            if (cleanA === cleanB) {
                bestScore = Math.max(bestScore, 0.98);
            } else if (cleanA.startsWith(cleanB) || cleanB.startsWith(cleanA)) {
                bestScore = Math.max(bestScore, 0.92);
            }
        }
    }

    // Also check if car's SKU appears anywhere directly in raw OCR text
    if (car.modelId) {
        const cleanCarSku = car.modelId.toLowerCase().replace(/[^a-z0-9]/g, '');
        const cleanRaw = rawOcrText.toLowerCase().replace(/[^a-z0-9]/g, '');
        if (cleanCarSku.length >= 4 && cleanRaw.includes(cleanCarSku)) {
            bestScore = Math.max(bestScore, 0.95);
        }
    }

    // 2. Token & phrase overlap between scanned text and collection car's model/make/maker
    const scanCorpus = [
        rawOcrText,
        parsed.modelMaker !== 'Unknown Maker' ? parsed.modelMaker : '',
        parsed.carMake !== 'Unknown Make' ? parsed.carMake : '',
        parsed.model !== 'Unknown Model' ? parsed.model : '',
    ]
        .join(' ')
        .toLowerCase();

    const scanTokenSet = new Set(tokenizeWords(scanCorpus));
    const modelTokens = tokenizeWords(car.model);

    if (modelTokens.length > 0 && scanTokenSet.size > 0) {
        let matchedModelTokens = 0;
        for (const mt of modelTokens) {
            if (scanTokenSet.has(mt) || scanCorpus.includes(mt)) {
                matchedModelTokens++;
            }
        }
        const modelCoverage = matchedModelTokens / modelTokens.length;

        const makeMatched =
            car.carMake &&
            car.carMake !== 'Unknown Make' &&
            (parsed.carMake.toLowerCase() === car.carMake.toLowerCase() ||
                scanCorpus.includes(car.carMake.toLowerCase()));

        const makerMatched =
            car.modelMaker &&
            car.modelMaker !== 'Unknown Maker' &&
            (parsed.modelMaker.toLowerCase() === car.modelMaker.toLowerCase() ||
                scanCorpus.includes(car.modelMaker.toLowerCase()));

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
    /**
     * Runs local on-device models on a cropped box art or car photo:
     * 1. On-device ML Kit Text Recognition (spatial blocks + diecast box-art parser)
     * 2. On-device TensorFlow Lite MobileNetV2 visual embeddings + local SQLite cosine similarity
     * 3. Multi-modal ownership matching with forgiving thresholds so owned cars reliably surface
     */
    async analyzeBoxArt(imageUri: string, existingCars: Car[]): Promise<BoxArtDetectionResult> {
        const [ocrResult, queryVector] = await Promise.all([
            TextRecognition.recognize(imageUri).catch(err => {
                console.warn('BoxArtDetectionService: ML Kit OCR error:', err);
                return { text: '', blocks: [] };
            }),
            vectorSearchService.generateEmbedding(imageUri).catch(err => {
                console.warn('BoxArtDetectionService: TFLite embedding error:', err);
                return null;
            }),
        ]);

        const parsed: ParsedDiecastInfo = parseBoxArtRecognition(ocrResult);
        let detectionSource: 'ocr' | 'ocr+visual' | 'visual' = 'ocr';

        // Query local TFLite vector database for visually similar boxes/cars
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

        // Use local visual similarity to fill in Model Maker / Car Make / Model when scanning loose cars or graphic logos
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

        // 1. Score all cars via SKU + token/phrase coverage
        const rawOcrText = ocrResult?.text || '';
        for (const car of existingCars) {
            const tScore = scoreCollectionTextMatch(parsed, rawOcrText, car);
            if (tScore > 0) {
                textScoreById.set(car.id, tScore);
            }
        }

        // 2. Composite Fuse.js search with ignoreLocation:true so multi-word queries match cleanly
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

        // 3. Record visual similarity scores (lowered floor to 0.38 so visual candidates reliably surface)
        for (const vm of visualMatches) {
            if (vm.similarity >= 0.38) {
                visualScoreById.set(vm.car.id, vm.similarity);
            }
        }

        // 4. Fuse text and visual scores per car (synergy boost when both text & visual signals match!)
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
                // Both OCR and visual TFLite agree on this car
                combined = Math.min(0.99, combined + 0.14);
            }

            if (combined >= 0.38) {
                mergedMatches.push({ car, similarity: Number(combined.toFixed(3)) });
            }
        }

        mergedMatches.sort((a, b) => b.similarity - a.similarity);
        const topMatches = mergedMatches.slice(0, 6);

        // Lowered ownership threshold to 0.60 so angled/handheld scans of owned cars trigger "In Your Collection!"
        const alreadyOwned = topMatches.some(m => m.similarity >= 0.6);

        return {
            ...parsed,
            detectionSource,
            ownedMatches: topMatches,
            alreadyOwned,
        };
    }
}

export const boxArtDetectionService = new BoxArtDetectionService();
