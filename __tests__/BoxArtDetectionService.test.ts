import TextRecognition from '@react-native-ml-kit/text-recognition';
import { boxArtDetectionService } from '../src/services/BoxArtDetectionService';
import { vectorSearchService } from '../src/services/VectorSearchService';
import { Car } from '../src/context/CollectionContext';

describe('BoxArtDetectionService', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    const sampleCollection: Car[] = [
        {
            id: 'c1',
            modelMaker: 'MINI GT',
            carMake: 'Mercedes-Benz',
            model: '190E 2.5-16 Evolution II',
            brand: 'Mercedes-Benz',
            modelId: 'MGT00542',
            scale: '1:64',
            condition: 'Mint in Box',
            quantity: 1,
            tags: [],
            images: [],
        },
        {
            id: 'c2',
            modelMaker: 'Pop Race',
            carMake: 'Ferrari',
            model: 'F40 Competizione',
            brand: 'Ferrari',
            modelId: 'PR640098',
            scale: '1:64',
            condition: 'Mint in Box',
            quantity: 1,
            tags: [],
            images: [],
        },
    ];

    it('flags alreadyOwned when scanned box matches an existing SKU in the collection', async () => {
        (TextRecognition.recognize as jest.Mock).mockResolvedValue({
            text: 'MINI GT\nMercedes-Benz 190E 2.5-16 Evolution II\nMGT00542\n1:64',
            blocks: [],
        });
        (vectorSearchService.generateEmbedding as jest.Mock).mockResolvedValue(
            new Float32Array([0.5, 0.5])
        );
        (vectorSearchService.findSimilar as jest.Mock).mockResolvedValue([]);

        const res = await boxArtDetectionService.analyzeBoxArt('file://box.jpg', sampleCollection);
        expect(res.modelMaker).toBe('MINI GT');
        expect(res.carMake).toBe('Mercedes-Benz');
        expect(res.alreadyOwned).toBe(true);
        expect(res.ownedMatches[0].car.id).toBe('c1');
    });

    it('recognizes an owned car even without SKU when multi-word maker + make + model match', async () => {
        (TextRecognition.recognize as jest.Mock).mockResolvedValue({
            text: 'POP RACE\nFerrari F40 Competizione\n1:64',
            blocks: [],
        });
        (vectorSearchService.generateEmbedding as jest.Mock).mockResolvedValue(
            new Float32Array([0.2, 0.8])
        );
        (vectorSearchService.findSimilar as jest.Mock).mockResolvedValue([]);

        const res = await boxArtDetectionService.analyzeBoxArt(
            'file://box_no_sku.jpg',
            sampleCollection
        );
        expect(res.alreadyOwned).toBe(true);
        expect(res.ownedMatches[0].car.id).toBe('c2');
    });

    it('detects an owned loose car via visual similarity (~0.64) when no box text is present', async () => {
        (TextRecognition.recognize as jest.Mock).mockResolvedValue({
            text: '',
            blocks: [],
        });
        (vectorSearchService.generateEmbedding as jest.Mock).mockResolvedValue(
            new Float32Array([0.8, 0.2])
        );
        (vectorSearchService.findSimilar as jest.Mock).mockResolvedValue([
            { carId: 'c1', similarity: 0.64 },
        ]);

        const res = await boxArtDetectionService.analyzeBoxArt(
            'file://loose_car.jpg',
            sampleCollection
        );
        expect(res.alreadyOwned).toBe(true);
        expect(res.ownedMatches).toHaveLength(1);
        expect(res.ownedMatches[0].car.id).toBe('c1');
    });

    it('uses local TFLite visual similarity to infer modelMaker when stylized logo was missed by OCR', async () => {
        (TextRecognition.recognize as jest.Mock).mockResolvedValue({
            text: '296 GT3\n1:64',
            blocks: [],
        });
        (vectorSearchService.generateEmbedding as jest.Mock).mockResolvedValue(
            new Float32Array([0.9, 0.1])
        );
        (vectorSearchService.findSimilar as jest.Mock).mockResolvedValue([
            { carId: 'c2', similarity: 0.68 },
        ]);

        const res = await boxArtDetectionService.analyzeBoxArt('file://box2.jpg', sampleCollection);
        expect(res.modelMaker).toBe('Pop Race');
        expect(res.carMake).toBe('Ferrari');
        expect(res.model).toBe('296 GT3');
        expect(res.detectionSource).toBe('ocr+visual');
        // Different car (296 GT3 vs F40), still surfaces c2 as a visually similar candidate below 0.60 or check
        expect(res.ownedMatches[0].car.id).toBe('c2');
    });
});
