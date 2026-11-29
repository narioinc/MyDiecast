import type { Car } from '../context/CollectionContext';

const escapeCsvField = (value: string | number | undefined | null): string => {
    if (value === undefined || value === null) return '';
    const str = String(value);
    if (/[",\n\r]/.test(str)) {
        return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
};

export const generateCollectionCsv = (cars: Car[]): string => {
    const headers = [
        'Model Maker',
        'Car Manufacturer',
        'Car Name',
        'Model ID / SKU',
        'Barcode',
        'Scale',
        'Year',
        'Condition',
        'Quantity',
        'Purchase Price',
        'Purchase Date',
        'Store',
        'Storage Location',
        'Tags',
        'Notes',
        'Added At',
    ];

    const rows = cars.map(car =>
        [
            car.modelMaker,
            car.carMake,
            car.model,
            car.modelId || '',
            car.barcode || '',
            car.scale,
            car.year || '',
            car.condition,
            car.quantity ?? 1,
            car.purchasePrice !== undefined ? car.purchasePrice : '',
            car.purchaseDate || '',
            car.store || '',
            car.storageLocation || '',
            (car.tags || []).join('; '),
            car.notes || '',
            car.addedAt || '',
        ]
            .map(escapeCsvField)
            .join(',')
    );

    return [headers.join(','), ...rows].join('\n');
};
