import { Buffer } from 'buffer';
import TextRecognition from '@react-native-ml-kit/text-recognition';
import { createZipArchive, readZipArchive } from '../src/utils/zipArchive';
import { generateCollectionCsv } from '../src/utils/csvExport';
import {
    isValidGtinBarcode,
    parseOCRText,
    extractBarcodeForDedicatedScan,
} from '../src/utils/ocrParser';
import { boxArtDetectionService } from '../src/services/BoxArtDetectionService';
import { vectorSearchService } from '../src/services/VectorSearchService';
import { Car, WishlistItem } from '../src/context/CollectionContext';

describe('Offline Collector Features', () => {
    test('ZIP archive round-trips collection.json and photo binary entries', () => {
        const manifest = Buffer.from(JSON.stringify({ version: 3, cars: [{ id: 'c1' }] }), 'utf8');
        const fakePhoto = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x01, 0x02, 0x03, 0xff, 0xd9]);

        const zipBuf = createZipArchive([
            { name: 'collection.json', data: manifest },
            { name: 'photos/c1_0.jpg', data: fakePhoto },
        ]);

        const extracted = readZipArchive(zipBuf);
        expect(extracted).toHaveLength(2);
        expect(extracted[0].name).toBe('collection.json');
        expect(JSON.parse(extracted[0].data.toString('utf8')).version).toBe(3);
        expect(extracted[1].name).toBe('photos/c1_0.jpg');
        expect(Buffer.compare(extracted[1].data, fakePhoto)).toBe(0);
    });

    test('CSV export formats and escapes all collector fields properly', () => {
        const cars: Car[] = [
            {
                id: '1',
                modelMaker: 'MINI GT',
                carMake: 'Porsche',
                model: '911 GT3 RS "Weissach"',
                brand: 'Porsche',
                modelId: 'MGT00600',
                barcode: '4895183675215',
                scale: '1:64',
                year: '2024',
                condition: 'Mint in Box',
                quantity: 2,
                tags: ['Chase', 'Mijo Exclusive'],
                storageLocation: 'Display Case A',
                purchasePrice: 15.5,
                purchaseDate: '2026-11-29',
                store: 'Hobby Shop, Downtown',
                images: [],
                notes: 'Mint condition',
            },
        ];

        const csv = generateCollectionCsv(cars);
        expect(csv).toContain('Model Maker,Car Manufacturer,Car Name');
        expect(csv).toContain('"911 GT3 RS ""Weissach"""');
        expect(csv).toContain('4895183675215');
        expect(csv).toContain('Chase; Mijo Exclusive');
        expect(csv).toContain('"Hobby Shop, Downtown"');
        expect(csv).toContain('15.5');
    });

    test('validates GS1 UPC/EAN barcodes and extracts them during box OCR', () => {
        // Valid EAN-13 (4895183675215)
        expect(isValidGtinBarcode('4895183675215')).toBe(true);
        // Invalid check digit
        expect(isValidGtinBarcode('4895183675219')).toBe(false);

        const parsed = parseOCRText('MINI GT\nPorsche 911 GT3\nMGT00600\n4895183675215');
        expect(parsed.barcode).toBe('4895183675215');
        expect(parsed.modelMaker).toBe('MINI GT');

        // Spaced EAN-13 with OCR lookalike 'I' for '1'
        expect(extractBarcodeForDedicatedScan('4 895I83 675215')).toBe('4895183675215');
    });

    test('detects exact barcode ownership and Wishlist alerts during Smart Search scan', async () => {
        (vectorSearchService.generateEmbedding as jest.Mock).mockResolvedValue(null);
        (TextRecognition.recognize as jest.Mock).mockResolvedValue({
            text: 'POP RACE\nFerrari F40\n4895183675215',
            blocks: [],
        });

        const owned: Car[] = [
            {
                id: 'own1',
                modelMaker: 'Pop Race',
                carMake: 'Ferrari',
                model: 'F40',
                brand: 'Ferrari',
                barcode: '4895183675215',
                scale: '1:64',
                condition: 'Mint in Box',
                quantity: 1,
                tags: [],
                images: [],
            },
        ];

        const wishlist: WishlistItem[] = [
            {
                id: 'w1',
                modelMaker: 'Pop Race',
                carMake: 'Ferrari',
                model: 'F40',
                scale: '1:64',
                targetPrice: 22,
                addedAt: '2026-11-29T00:00:00Z',
            },
        ];

        const res = await boxArtDetectionService.analyzeBoxArt(
            'file://scan.jpg',
            owned,
            wishlist
        );
        expect(res.alreadyOwned).toBe(true);
        expect(res.ownedMatches[0].similarity).toBeGreaterThanOrEqual(0.99);
        expect(res.wishlistMatches).toHaveLength(1);
        expect(res.wishlistMatches[0].id).toBe('w1');
    });
});
