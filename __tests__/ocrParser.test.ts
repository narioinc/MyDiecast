import { parseOCRText, parseBoxArtRecognition } from '../src/utils/ocrParser';

describe('ocrParser & Box Art Recognition', () => {
    test('detects MINI GT, Mercedes-Benz car manufacturer, car name, and MGT SKU from box art', () => {
        const text = `
          MINI GT
          1:64
          Mercedes-Benz 190E 2.5-16
          Evolution II #3
          MGT00542-L
          WARNING: CHOKING HAZARD - SMALL PARTS
          TSM-MODEL
        `;
        const result = parseOCRText(text);
        expect(result.modelMaker).toBe('MINI GT');
        expect(result.carMake).toBe('Mercedes-Benz');
        expect(result.model).toContain('190E 2.5-16');
        expect(result.model).toContain('Evolution II');
        expect(result.model).not.toContain('CHOKING HAZARD');
        expect(result.scale).toBe('1:64');
        expect(result.modelId).toBe('MGT00542-L');
    });

    test('detects Pop Race from PR64 SKU and infers Ferrari from F40 even without Ferrari text', () => {
        const text = `
          POP RACE
          F40 COMPETIZIONE
          1/64 SCALE
          PR640098
        `;
        const result = parseOCRText(text);
        expect(result.modelMaker).toBe('Pop Race');
        expect(result.carMake).toBe('Ferrari');
        expect(result.model).toBe('F40 COMPETIZIONE');
        expect(result.modelId).toBe('PR640098');
        expect(result.scale).toBe('1:64');
    });

    test('detects Pop Race deterministically from SKU even when stylized logo text is missing', () => {
        const text = `
          CLK GTR D2 PRIVAT
          PR64-0115
        `;
        const result = parseOCRText(text);
        expect(result.modelMaker).toBe('Pop Race');
        expect(result.carMake).toBe('Mercedes-Benz');
        expect(result.model).toContain('CLK GTR');
        expect(result.modelId).toBe('PR64-0115');
    });

    test('normalizes OCR typos like M1N1 GT and MERCEDEX', () => {
        const text = `
          M1N1 GT
          MERCEDEX AMG GT3 EVO
          MGT00612
        `;
        const result = parseOCRText(text);
        expect(result.modelMaker).toBe('MINI GT');
        expect(result.carMake).toBe('Mercedes-Benz');
        expect(result.model).toBe('AMG GT3 EVO');
        expect(result.modelId).toBe('MGT00612');
    });

    test('prefers Kaido House on Kaido House x MINI GT collaboration boxes', () => {
        const text = `
          KAIDO HOUSE
          MINI GT
          NISSAN SKYLINE GT-R (R34)
          KHMG095
        `;
        const result = parseOCRText(text);
        expect(result.modelMaker).toBe('Kaido House');
        expect(result.carMake).toBe('Nissan');
        expect(result.model).toContain('SKYLINE GT-R (R34)');
        expect(result.modelId).toBe('KHMG095');
    });

    test('parses spatial ML Kit TextRecognitionResult blocks using frame heights', () => {
        const mlKitResult = {
            text: 'POP RACE\nPORSCHE 911 GT3 RS\nPR640102\nMADE IN CHINA',
            blocks: [
                {
                    text: 'POP RACE',
                    frame: { top: 10, left: 10, width: 120, height: 24 },
                    lines: [
                        {
                            text: 'POP RACE',
                            frame: { top: 10, left: 10, width: 120, height: 24 },
                            elements: [],
                            recognizedLanguages: [],
                        },
                    ],
                    recognizedLanguages: [],
                },
                {
                    text: 'PORSCHE 911 GT3 RS',
                    frame: { top: 50, left: 10, width: 220, height: 38 },
                    lines: [
                        {
                            text: 'PORSCHE 911 GT3 RS',
                            frame: { top: 50, left: 10, width: 220, height: 38 },
                            elements: [],
                            recognizedLanguages: [],
                        },
                    ],
                    recognizedLanguages: [],
                },
                {
                    text: 'PR640102',
                    frame: { top: 110, left: 10, width: 80, height: 18 },
                    lines: [
                        {
                            text: 'PR640102',
                            frame: { top: 110, left: 10, width: 80, height: 18 },
                            elements: [],
                            recognizedLanguages: [],
                        },
                    ],
                    recognizedLanguages: [],
                },
            ],
        };

        const result = parseBoxArtRecognition(mlKitResult as any);
        expect(result.modelMaker).toBe('Pop Race');
        expect(result.carMake).toBe('Porsche');
        expect(result.model).toBe('911 GT3 RS');
        expect(result.modelId).toBe('PR640102');
    });

    test('provides fallback values for unknown text', () => {
        const result = parseOCRText('RANDOM CUSTOM DIECAST');
        expect(result.modelMaker).toBe('Unknown Maker');
        expect(result.carMake).toBe('Unknown Make');
        expect(result.brand).toBe('Unknown Manufacturer');
        expect(result.model).toBe('RANDOM CUSTOM DIECAST');
    });
});
