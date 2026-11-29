import 'react-native-gesture-handler/jestSetup';

jest.mock('@react-native-async-storage/async-storage', () =>
    require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);

jest.mock('react-native-vector-icons/MaterialCommunityIcons', () => {
    const React = require('react');
    return function MockIcon() {
        return React.createElement('Icon');
    };
});

jest.mock('react-native-image-zoom-viewer', () => 'ImageViewer');

jest.mock('react-native-camera-kit', () => ({
    Camera: () => null,
    CameraType: { Back: 'back', Front: 'front' },
}));

jest.mock('@react-navigation/native', () => {
    return {
        ...jest.requireActual('@react-navigation/native'),
        useNavigation: () => ({
            navigate: jest.fn(),
            goBack: jest.fn(),
        }),
        useRoute: () => ({
            params: {},
        }),
    };
});

jest.mock('react-native-fs', () => ({
    readFile: jest.fn(),
    writeFile: jest.fn(),
    mkdir: jest.fn().mockResolvedValue(undefined),
    TemporaryDirectoryPath: 'tmp',
    DocumentDirectoryPath: 'docs',
}));

jest.mock('react-native-share', () => ({
    default: {
        open: jest.fn(),
    },
}));

jest.mock('@react-native-documents/picker', () => ({
    pick: jest.fn(),
}));

jest.mock('react-native-image-crop-picker', () => ({
    openCamera: jest.fn(),
    openPicker: jest.fn(),
}));

jest.mock('@react-native-ml-kit/text-recognition', () => ({
    recognize: jest.fn(),
}));

jest.mock('@react-native-ml-kit/barcode-scanning', () => ({
    __esModule: true,
    BarcodeFormat: {
        UNKNOWN: -1,
        ALL_FORMATS: 0,
        CODE_128: 1,
        CODE_39: 2,
        CODE_93: 4,
        CODABAR: 8,
        DATA_MATRIX: 16,
        EAN_13: 32,
        EAN_8: 64,
        ITF: 128,
        QR_CODE: 256,
        UPC_A: 512,
        UPC_E: 1024,
        PDF417: 2048,
        AZTEC: 4096,
    },
    default: {
        scan: jest.fn().mockResolvedValue([]),
    },
}));

jest.mock('react-native-fast-tflite', () => ({
    loadTensorflowModel: jest.fn(),
}));

jest.mock('@op-engineering/op-sqlite', () => ({
    open: jest.fn(() => ({
        execute: jest.fn(),
    })),
}));

jest.mock('./src/services/VectorSearchService', () => ({
    vectorSearchService: {
        init: jest.fn(),
        generateEmbedding: jest.fn(),
        hasEmbedding: jest.fn().mockResolvedValue(true),
        storeEmbedding: jest.fn(),
        storeEmbeddingsForCar: jest.fn(),
        removeEmbedding: jest.fn(),
        clearAllEmbeddings: jest.fn(),
        findSimilar: jest.fn(),
    },
}));
