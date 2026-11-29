import type { TextRecognitionResult, TextLine } from '@react-native-ml-kit/text-recognition';
import {
    MODEL_MAKER_CATALOG,
    CAR_MAKE_CATALOG,
    KNOWN_SCALES,
} from '../constants/diecastCatalog';

export interface ParsedDiecastInfo {
    /** Canonical diecast maker, e.g. "MINI GT", "Pop Race", "Hot Wheels" */
    modelMaker: string;
    /** Canonical car manufacturer / automaker, e.g. "Mercedes-Benz", "Ferrari", "Porsche" */
    carMake: string;
    /** Clean extracted car name / model, e.g. "190E 2.5-16 Evolution II", "F40 Competizione" */
    model: string;
    /** Release SKU / box catalog code, e.g. "MGT00542-L", "PR640098", "HKC27" */
    modelId: string;
    /** Validated UPC/EAN barcode digits if detected on box */
    barcode?: string;
    /** Scale ratio, e.g. "1:64" */
    scale: string;
    /** Optional 4-digit car/release year if detected on box */
    year?: string;
    /** Confidence score from 0 to 1 based on matched box signals */
    confidence: number;
    /** Cleaned non-boilerplate lines found on the box (for quick user tap-selection) */
    candidateLines: string[];
    /** Backwards-compatible aliases */
    manufacturer: string;
    brand: string;
}

/**
 * Validates GS1 GTIN check digit (EAN-8, UPC-A 12, EAN-13, GTIN-14)
 * so random long numbers aren't mistaken for retail box barcodes.
 */
export const isValidGtinBarcode = (digits: string): boolean => {
    if (!/^(?:\d{8}|\d{12}|\d{13}|\d{14})$/.test(digits)) return false;
    const nums = digits.split('').map(Number);
    const checkDigit = nums[nums.length - 1];
    let sum = 0;
    for (let i = nums.length - 2, pos = 1; i >= 0; i--, pos++) {
        sum += nums[i] * (pos % 2 === 1 ? 3 : 1);
    }
    const expected = (10 - (sum % 10)) % 10;
    return checkDigit === expected;
};

const normalizeBarcodeOcrLine = (line: string): string => {
    // Only normalize O/I/l -> 0/1 when line is predominantly digits (typical of barcode caption)
    const digitCount = (line.match(/\d/g) || []).length;
    if (digitCount < 6) return line;
    return line
        .replace(/[oO]/g, '0')
        .replace(/[iIl|]/g, '1')
        .replace(/[sS]/g, '5')
        .replace(/[bB]/g, '8');
};

export const extractBarcodeFromText = (text: string): string | undefined => {
    const lines = text.split(/\r?\n/);
    for (const rawLine of lines) {
        const line = normalizeBarcodeOcrLine(rawLine);
        const candidates = line.match(/\b(?:\d[ \t-]?){8,14}\b/g) || [];
        for (const raw of candidates) {
            const digits = raw.replace(/[ \t-]/g, '');
            if (isValidGtinBarcode(digits)) {
                return digits;
            }
        }
        // Also check full line stripped of spaces/dashes (handles "4 895183 675215" style captions)
        const compact = line.replace(/[ \t-]/g, '');
        if (/^\d{8,14}$/.test(compact) && isValidGtinBarcode(compact)) {
            return compact;
        }
    }
    return undefined;
};

/**
 * Used when the user explicitly triggers the camera Barcode Scan button.
 * Prefers GS1-valid UPC/EAN barcodes, falling back to the longest 8-14 digit numeric string.
 */
export const extractBarcodeForDedicatedScan = (text: string): string | undefined => {
    const strict = extractBarcodeFromText(text);
    if (strict) return strict;

    let bestFallback: string | undefined;
    const lines = text.split(/\r?\n/);
    for (const rawLine of lines) {
        const line = normalizeBarcodeOcrLine(rawLine);
        const matches = line.match(/(?:\d[ \t-]?){8,14}/g) || [];
        for (const m of matches) {
            const digits = m.replace(/[ \t-]/g, '');
            if (digits.length >= 8 && digits.length <= 14) {
                if (!bestFallback || digits.length > bestFallback.length) {
                    bestFallback = digits;
                }
            }
        }
    }
    return bestFallback;
};

interface ScoredLine {
    text: string;
    height: number;
    top: number;
}

const PACKAGING_NOISE_PATTERNS: RegExp[] = [
    /\bwarning\b/i,
    /\bchoking\s+hazard\b/i,
    /\bsmall\s+parts\b/i,
    /\bnot\s+suitable\b/i,
    /\bchildren\s+under\b/i,
    /\bages?\s*\d+\s*\+?/i,
    /\b\d+\s*\+\s*(?:years|yrs|ans)?$/i,
    /\bmade\s+in\s+(?:china|malaysia|thailand|vietnam|italy|japan|indonesia|macau)\b/i,
    /\bofficially\s+licensed\b/i,
    /\blicensed\s+by\b/i,
    /\ball\s+rights\s+reserved\b/i,
    /\btrademarks?\b/i,
    /\bcopyright\b/i,
    /\bcollectible\s+model\b/i,
    /\badult\s+collectible\b/i,
    /\bnot\s+a\s+toy\b/i,
    /\bdie-?cast\s+metal\b/i,
    /\bmetal\s+body\b/i,
    /\bwww\./i,
    /\.com\b/i,
    /\bhttp/i,
    /^[\d\s-]{8,}$/, // Barcodes / EAN / UPC numbers
];

const escapeRegExp = (s: string): string => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const containsAliasWord = (haystackLower: string, needleLower: string): boolean => {
    if (needleLower.length <= 3) {
        const re = new RegExp(`\\b${escapeRegExp(needleLower)}\\b`, 'i');
        return re.test(haystackLower);
    }
    return haystackLower.includes(needleLower);
};

const isPackagingNoise = (line: string): boolean => {
    const trimmed = line.trim();
    if (trimmed.length < 2) return true;
    return PACKAGING_NOISE_PATTERNS.some(re => re.test(trimmed));
};

const extractScoredLines = (input: string | TextRecognitionResult): { fullText: string; lines: ScoredLine[] } => {
    if (typeof input === 'string') {
        const rawLines = input
            .split('\n')
            .map(l => l.trim())
            .filter(l => l.length > 0);
        return {
            fullText: input,
            lines: rawLines.map((text, idx) => ({
                text,
                height: 20,
                top: idx * 24,
            })),
        };
    }

    const collected: ScoredLine[] = [];
    if (Array.isArray(input.blocks) && input.blocks.length > 0) {
        for (const block of input.blocks) {
            if (!Array.isArray(block.lines)) continue;
            for (const line of block.lines as TextLine[]) {
                const trimmed = (line.text || '').trim();
                if (!trimmed) continue;
                collected.push({
                    text: trimmed,
                    height: line.frame?.height ?? block.frame?.height ?? 20,
                    top: line.frame?.top ?? block.frame?.top ?? 0,
                });
            }
        }
    }

    if (collected.length === 0 && input.text) {
        return extractScoredLines(input.text);
    }

    // Sort top-to-bottom for coherent multi-line model titles
    collected.sort((a, b) => a.top - b.top);
    return {
        fullText: input.text || collected.map(l => l.text).join('\n'),
        lines: collected,
    };
};

/**
 * Strips maker names, scale markers, SKU codes, and redundant automaker prefixes from a car model line.
 */
const cleanCarModelLine = (
    rawLine: string,
    detectedMaker: string,
    detectedMake: string,
    detectedModelId: string
): string => {
    let cleaned = rawLine;

    // Remove scale tokens like "1:64 SCALE", "1/64", "SCALE 1:64"
    cleaned = cleaned.replace(/\bscale\s*1\s*[:/.\s]\s*\d{2}\b/gi, ' ');
    cleaned = cleaned.replace(/\b1\s*[:/]\s*\d{2}\s*(?:scale)?\b/gi, ' ');

    // Remove detected SKU / modelId
    if (detectedModelId) {
        cleaned = cleaned.replace(new RegExp(`\\b${escapeRegExp(detectedModelId)}\\b`, 'gi'), ' ');
    }

    // Remove detected Model Maker and its aliases
    if (detectedMaker) {
        const makerEntry = MODEL_MAKER_CATALOG.find(m => m.name === detectedMaker);
        const makerTerms = makerEntry ? [makerEntry.name, ...makerEntry.aliases] : [detectedMaker];
        for (const term of makerTerms) {
            if (term.length >= 3) {
                cleaned = cleaned.replace(new RegExp(`\\b${escapeRegExp(term)}\\b`, 'gi'), ' ');
            }
        }
    }

    // Remove leading Car Manufacturer prefix so carMake="Mercedes-Benz" + model="190E 2.5-16 Evo II" don't duplicate
    if (detectedMake) {
        const makeEntry = CAR_MAKE_CATALOG.find(c => c.name === detectedMake);
        const makeTerms = makeEntry
            ? [makeEntry.name, ...makeEntry.aliases].filter(a => a !== 'amg') // keep "AMG" if part of "AMG GT3"
            : [detectedMake];
        // Sort longest first so "Mercedes-Benz" strips completely before "Mercedes"
        makeTerms.sort((a, b) => b.length - a.length);
        for (const term of makeTerms) {
            const prefixRegex = new RegExp(`^\\s*${escapeRegExp(term)}\\b[-:\\s]*`, 'i');
            if (prefixRegex.test(cleaned)) {
                const stripped = cleaned.replace(prefixRegex, '').trim();
                if (stripped.length >= 2) {
                    cleaned = stripped;
                    break;
                }
            }
        }
    }

    return cleaned.replace(/\s{2,}/g, ' ').replace(/^[-–—:|•\s]+|[-–—:|•\s]+$/g, '').trim();
};

/**
 * Parses either raw OCR text or a full ML Kit TextRecognitionResult (with spatial blocks/frames)
 * to extract Model Maker (e.g., MINI GT, Pop Race), Car Manufacturer (e.g., Mercedes-Benz, Ferrari),
 * Car Name / Model, Model ID / SKU, Scale, and Year.
 */
export const parseBoxArtRecognition = (input: string | TextRecognitionResult): ParsedDiecastInfo => {
    const { fullText, lines } = extractScoredLines(input);
    const normalizedFullText = fullText.replace(/\s+/g, ' ').trim();
    const lowerFullText = normalizedFullText.toLowerCase();

    let modelMaker = '';
    let carMake = '';
    let model = '';
    let modelId = '';
    let scale = '';
    let year: string | undefined;
    const barcode = extractBarcodeFromText(fullText);
    let signalsMatched = barcode ? 1 : 0;

    // 1. Detect Scale (supports 1:64, 1/64, 1.64, 1 64)
    const scaleRegexMatch = normalizedFullText.match(/\b1\s*[:/.\s]\s*(8|9|12|18|24|32|43|64|87)\b/);
    if (scaleRegexMatch) {
        scale = `1:${scaleRegexMatch[1]}`;
        signalsMatched += 1;
    } else {
        for (const s of KNOWN_SCALES) {
            if (lowerFullText.includes(s)) {
                scale = s;
                signalsMatched += 1;
                break;
            }
        }
    }

    // 2. Detect Model Maker via deterministic SKU / Catalog code first (works even if graphic logo wasn't OCR'd!)
    for (const maker of MODEL_MAKER_CATALOG) {
        for (const skuRe of maker.skuPatterns) {
            const skuMatch = normalizedFullText.match(skuRe);
            if (skuMatch) {
                modelId = skuMatch[0].toUpperCase().replace(/\s+/g, '');
                modelMaker = maker.name;
                signalsMatched += 2;
                if (!scale && maker.defaultScale) {
                    scale = maker.defaultScale;
                }
                break;
            }
        }
        if (modelMaker) break;
    }

    // 3. Detect or refine Model Maker via brand/alias text (e.g., Kaido House x MINI GT, Pop Race, Inno64)
    for (const maker of MODEL_MAKER_CATALOG) {
        const matchedAlias = [maker.name.toLowerCase(), ...maker.aliases].some(alias =>
            containsAliasWord(lowerFullText, alias)
        );
        if (matchedAlias) {
            // Prefer Kaido House if both Kaido House and MINI GT appear on box
            if (!modelMaker || (modelMaker === 'MINI GT' && maker.name === 'Kaido House')) {
                modelMaker = maker.name;
            }
            signalsMatched += 1;
            if (!scale && maker.defaultScale) {
                scale = maker.defaultScale;
            }
            break;
        }
    }

    // 4. Generic Model ID fallback if not already captured by maker SKU pattern
    if (!modelId) {
        // Match MINI GT box number like "#542" or "NO. 542" or generic diecast codes like "HKC27", "PR64-012"
        const boxNumMatch =
            normalizedFullText.match(/\b[A-Z]{2,4}[- ]?\d{2,6}(?:-[A-Z0-9]{1,3})?\b/) ||
            (modelMaker === 'MINI GT' ? normalizedFullText.match(/#\s?(\d{2,4})\b/) : null);
        if (boxNumMatch) {
            const candidateId = boxNumMatch[0].trim();
            // Avoid mistaking car model names like "GT3", "F40", "R34", "M3", "A80", "Z06", "190E" for a SKU!
            const carModelCodePattern = /^(?:GT\d|F\d{2}|R3\d|S1\d|AE86|FD3S|FC3S|EK9|EG6|FL5|FK8|A80|A90|Z06|ZR1|C63|G63|E30|E36|E46|M\d|RS\d|DB\d+)$/i;
            if (!carModelCodePattern.test(candidateId)) {
                modelId = candidateId;
                signalsMatched += 1;
            }
        }
    }

    // 5. Detect Car Manufacturer (Make) via explicit name/alias (handles typos like "mercedex", "lamborgini", etc.)
    for (const makeEntry of CAR_MAKE_CATALOG) {
        const allNames = [makeEntry.name.toLowerCase(), ...makeEntry.aliases];
        if (allNames.some(alias => containsAliasWord(lowerFullText, alias))) {
            carMake = makeEntry.name;
            signalsMatched += 2;
            break;
        }
    }

    // 6. Infer Car Manufacturer from iconic car model names when box only has a graphic badge (e.g., "CLK GTR" -> Mercedes-Benz, "F40" -> Ferrari)
    if (!carMake) {
        for (const makeEntry of CAR_MAKE_CATALOG) {
            if (makeEntry.modelKeywords.some(kw => containsAliasWord(lowerFullText, kw))) {
                carMake = makeEntry.name;
                signalsMatched += 1;
                break;
            }
        }
    }

    // 7. Detect 4-digit Year if present (e.g., "1992 DTM", "2023 GT3 RS")
    const yearMatch = normalizedFullText.match(/\b(19[5-9]\d|20[0-2]\d)\b/);
    if (yearMatch) {
        year = yearMatch[1];
    }

    // 8. Filter out packaging noise lines and isolate clean candidate lines for Car Name
    const maxLineHeight = lines.reduce((max, l) => Math.max(max, l.height), 20);
    const cleanLines = lines.filter(l => {
        if (isPackagingNoise(l.text)) return false;
        const trimmed = l.text.trim();
        // Exclude pure scale or pure SKU lines
        if (/^(?:scale\s*)?1\s*[:/.\s]\s*\d{2}(?:\s*scale)?$/i.test(trimmed)) return false;
        if (modelId && trimmed.toUpperCase() === modelId.toUpperCase()) return false;
        return true;
    });

    const candidateModelLines: { cleaned: string; raw: string; score: number; index: number }[] = [];

    cleanLines.forEach((lineObj, index) => {
        const cleaned = cleanCarModelLine(lineObj.text, modelMaker, carMake, modelId);
        if (!cleaned || cleaned.length < 2) return;

        // Skip if line was ONLY the model maker or ONLY the car make
        if (modelMaker && cleaned.toLowerCase() === modelMaker.toLowerCase()) return;
        if (carMake && cleaned.toLowerCase() === carMake.toLowerCase()) return;

        let score = 0;
        // Spatial prominence bonus (larger font on box front)
        score += (lineObj.height / maxLineHeight) * 25;

        // Bonus if original line contained the carMake (e.g. "Mercedes-Benz 190E 2.5-16")
        if (carMake && containsAliasWord(lineObj.text.toLowerCase(), carMake.toLowerCase())) {
            score += 30;
        }

        // Bonus if line contains known car model keywords or typical trim/chassis tokens
        if (carMake) {
            const makeEntry = CAR_MAKE_CATALOG.find(c => c.name === carMake);
            if (makeEntry?.modelKeywords.some(kw => containsAliasWord(cleaned.toLowerCase(), kw))) {
                score += 35;
            }
        }
        if (/\b(?:gt\d?|gtr|gt-r|rs|evo|evolution|turbo|competizione|stradale|spyder|roadster|coupe|type\s*r|lbwk|liberty\s*walk|kaido|rwb|amg|nismo|spec)\b/i.test(cleaned)) {
            score += 20;
        }

        // Reasonable car name length bonus
        if (cleaned.length >= 3 && cleaned.length <= 48) {
            score += 10;
        }

        candidateModelLines.push({ cleaned, raw: lineObj.text, score, index });
    });

    if (candidateModelLines.length > 0) {
        candidateModelLines.sort((a, b) => b.score - a.score);
        const primary = candidateModelLines[0];
        model = primary.cleaned;

        // Check if the immediately following line on the box is a subtitle/variant (e.g. "Evolution II #3" right under "Mercedes-Benz 190E 2.5-16")
        const nextLine = candidateModelLines.find(c => c.index === primary.index + 1);
        if (
            nextLine &&
            nextLine.cleaned.length <= 32 &&
            !model.toLowerCase().includes(nextLine.cleaned.toLowerCase()) &&
            nextLine.score >= 22
        ) {
            model = `${model} ${nextLine.cleaned}`.replace(/\s{2,}/g, ' ').trim();
        }
    } else if (cleanLines.length > 0) {
        model = cleanCarModelLine(cleanLines[0].text, modelMaker, carMake, modelId) || cleanLines[0].text;
    }

    if (!scale) {
        scale = '1:64';
    }

    const finalModelMaker = modelMaker || 'Unknown Maker';
    const finalCarMake = carMake || 'Unknown Make';
    const finalModel = model || 'Unknown Model';
    const confidence = Math.min(1, Number((signalsMatched / 5).toFixed(2)));

    return {
        modelMaker: finalModelMaker,
        carMake: finalCarMake,
        model: finalModel,
        modelId,
        barcode,
        scale,
        year,
        confidence,
        candidateLines: cleanLines.map(l => l.text).slice(0, 8),
        manufacturer: finalModelMaker === 'Unknown Maker' ? 'Unknown Manufacturer' : finalModelMaker,
        brand:
            finalCarMake !== 'Unknown Make'
                ? finalCarMake
                : finalModelMaker !== 'Unknown Maker'
                ? finalModelMaker
                : 'Unknown Manufacturer',
    };
};

export const parseOCRText = (text: string): ParsedDiecastInfo => {
    return parseBoxArtRecognition(text);
};
