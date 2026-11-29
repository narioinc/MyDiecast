import React, { useState, useMemo } from 'react';
import { View, StyleSheet, FlatList } from 'react-native';
import {
    TextInput,
    Button,
    Appbar,
    useTheme,
    Surface,
    Text,
    List,
    IconButton,
} from 'react-native-paper';
import { useCollection, SimilarCarMatch } from '../context/CollectionContext';
import { useNavigation } from '@react-navigation/native';
import ImagePicker, { Image as PickedImage } from 'react-native-image-crop-picker';
import Fuse from 'fuse.js';
import { boxArtDetectionService, BoxArtDetectionResult } from '../services/BoxArtDetectionService';
import {
    detectDiecastAutoCrop,
    cropImageToNormalizedRect,
    AutoCropAnalysis,
    NormalizedCropRect,
} from '../utils/boxAutoCrop';
import ImagePreviewModal from '../components/ImagePreviewModal';
import AutoCropConfirmModal from '../components/AutoCropConfirmModal';
import BarcodeScannerModal from '../components/BarcodeScannerModal';
import SunsetAppHeader from '../components/SunsetAppHeader';
import CarCard from '../components/CarCard';

const SearchScreen = () => {
    const theme = useTheme();
    const navigation = useNavigation<any>();
    const { cars, wishlist, removeCar, findSimilarCarsWithScores } = useCollection();

    const [searchQuery, setSearchQuery] = useState('');
    const [isScanning, setIsScanning] = useState(false);
    const [isSearchingVisual, setIsSearchingVisual] = useState(false);
    const [visualResults, setVisualResults] = useState<SimilarCarMatch[]>([]);
    const [boxScanState, setBoxScanState] = useState<{
        imageUri: string;
        detection: BoxArtDetectionResult;
    } | null>(null);
    const [previewUrls, setPreviewUrls] = useState<string[]>([]);

    const [cropSession, setCropSession] = useState<{
        mode: 'box' | 'visual';
        analysis: AutoCropAnalysis;
    } | null>(null);
    const [isApplyingCrop, setIsApplyingCrop] = useState(false);
    const [barcodeModalVisible, setBarcodeModalVisible] = useState(false);

    const indexedCars = useMemo(
        () =>
            cars.map(car => ({
                car,
                composite: `${car.modelMaker} ${car.carMake} ${car.model} ${car.modelId || ''} ${
                    car.barcode || ''
                } ${car.storageLocation || ''} ${(car.tags || []).join(' ')} ${car.notes || ''}`,
                makeAndModel: `${car.carMake} ${car.model}`,
            })),
        [cars]
    );

    const fuse = useMemo(() => {
        return new Fuse(indexedCars, {
            keys: [
                { name: 'makeAndModel', weight: 0.45 },
                { name: 'composite', weight: 0.35 },
                { name: 'car.modelMaker', weight: 0.1 },
                { name: 'car.modelId', weight: 0.1 },
            ],
            ignoreLocation: true,
            threshold: 0.48,
            includeScore: true,
        });
    }, [indexedCars]);

    const fuzzyResults = useMemo((): SimilarCarMatch[] => {
        if (!searchQuery.trim()) return [];
        return fuse.search(searchQuery.trim()).map(result => ({
            car: result.item.car,
            similarity: 1 - (result.score ?? 0),
        }));
    }, [fuse, searchQuery]);

    const executePostCropSearch = async (mode: 'box' | 'visual', croppedUri: string) => {
        if (mode === 'visual') {
            setIsSearchingVisual(true);
            setSearchQuery('');
            setBoxScanState(null);
            try {
                const similar = await findSimilarCarsWithScores(croppedUri);
                setVisualResults(similar);
            } catch (e) {
                console.error('Visual Search failed', e);
            } finally {
                setIsSearchingVisual(false);
            }
        } else {
            setIsScanning(true);
            setSearchQuery('');
            setVisualResults([]);
            try {
                const detection = await boxArtDetectionService.analyzeBoxArt(
                    croppedUri,
                    cars,
                    wishlist
                );
                setBoxScanState({ imageUri: croppedUri, detection });
            } catch (e) {
                console.error('Box Art Lookup failed', e);
            } finally {
                setIsScanning(false);
            }
        }
    };

    const startCameraWithAutoCrop = async (mode: 'box' | 'visual') => {
        try {
            const image = await ImagePicker.openCamera({
                mediaType: 'photo',
                cropping: false,
                compressImageMaxWidth: 1400,
                compressImageMaxHeight: 1400,
                compressImageQuality: 0.92,
                forceJpg: true,
            });

            if (image) {
                const rawUri = (image as PickedImage).path;
                if (mode === 'box') setIsScanning(true);
                else setIsSearchingVisual(true);

                try {
                    const analysis = await detectDiecastAutoCrop(rawUri);
                    setIsScanning(false);
                    setIsSearchingVisual(false);
                    setCropSession({ mode, analysis });
                } catch {
                    setIsScanning(false);
                    setIsSearchingVisual(false);
                    await executePostCropSearch(mode, rawUri);
                }
            }
        } catch (error: any) {
            if (error.code !== 'E_PICKER_CANCELLED') {
                console.error('Camera Search Error: ', error);
            }
        }
    };

    const handleConfirmCrop = async (finalRect: NormalizedCropRect) => {
        if (!cropSession) return;
        const { mode, analysis } = cropSession;
        setIsApplyingCrop(true);
        try {
            const croppedUri = await cropImageToNormalizedRect(
                analysis.uprightImageUri,
                finalRect
            );
            setCropSession(null);
            setIsApplyingCrop(false);
            await executePostCropSearch(mode, croppedUri);
        } catch {
            const fallbackUri = analysis.uprightImageUri;
            setCropSession(null);
            setIsApplyingCrop(false);
            await executePostCropSearch(mode, fallbackUri);
        }
    };

    const handleAddScannedToCollection = (fromWishlistId?: string) => {
        if (!boxScanState) return;
        const { detection, imageUri } = boxScanState;
        navigation.navigate('AddCar', {
            fromWishlistId,
            prefill: {
                modelMaker:
                    detection.modelMaker !== 'Unknown Maker' ? detection.modelMaker : '',
                carMake: detection.carMake !== 'Unknown Make' ? detection.carMake : '',
                model: detection.model !== 'Unknown Model' ? detection.model : '',
                modelId: detection.modelId || '',
                barcode: detection.barcode || '',
                scale: detection.scale || '1:64',
                year: detection.year || '',
                imageUrl: imageUri,
            },
        });
    };

    const handleLiveBarcodeLookup = (code: string) => {
        setBarcodeModalVisible(false);
        setSearchQuery(code);
        setVisualResults([]);
        setBoxScanState(null);
    };

    const activeMatches: SimilarCarMatch[] = useMemo(() => {
        if (boxScanState) return boxScanState.detection.ownedMatches;
        if (visualResults.length > 0) return visualResults;
        return fuzzyResults;
    }, [boxScanState, visualResults, fuzzyResults]);

    const renderMatchItem = ({ item }: { item: SimilarCarMatch }) => (
        <View style={styles.cardWrap}>
            <CarCard
                car={item.car}
                similarityScore={visualResults.length > 0 || boxScanState ? item.similarity : undefined}
                onPress={() => navigation.navigate('CarDetail', { carId: item.car.id })}
                onDelete={() => removeCar(item.car.id)}
                onImagePress={() => {
                    const imgs = item.car.images?.length
                        ? item.car.images
                        : item.car.imageUrl
                        ? [item.car.imageUrl]
                        : [];
                    if (imgs.length > 0) setPreviewUrls(imgs);
                }}
            />
        </View>
    );

    const hasClosestCandidates =
        !!boxScanState &&
        !boxScanState.detection.alreadyOwned &&
        boxScanState.detection.ownedMatches.length > 0;

    const matchedWish = boxScanState?.detection.wishlistMatches?.[0];

    return (
        <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
            <SunsetAppHeader
                title="Smart Search & Scan"
                onBack={() => navigation.goBack()}
                rightActions={
                    <Appbar.Action
                        icon="barcode-scan"
                        color="#FFFFFF"
                        onPress={() => setBarcodeModalVisible(true)}
                    />
                }
            />

            <View style={styles.searchHeader}>
                <TextInput
                    label="Search Maker, Make, Car, SKU, Barcode, Tag..."
                    value={searchQuery}
                    onChangeText={t => {
                        setSearchQuery(t);
                        if (t) {
                            setVisualResults([]);
                            setBoxScanState(null);
                        }
                    }}
                    style={styles.searchInput}
                    mode="outlined"
                    left={<TextInput.Icon icon="magnify" />}
                    right={
                        searchQuery ? (
                            <TextInput.Icon icon="close" onPress={() => setSearchQuery('')} />
                        ) : null
                    }
                />
                <View style={styles.actionRow}>
                    <Button
                        icon="camera-enhance"
                        mode="contained"
                        onPress={() => startCameraWithAutoCrop('box')}
                        loading={isScanning}
                        style={[styles.actionButton, { flex: 1, marginRight: 8 }]}
                    >
                        Scan Box / Barcode
                    </Button>
                    <Button
                        icon="image-search"
                        mode="contained"
                        onPress={() => startCameraWithAutoCrop('visual')}
                        loading={isSearchingVisual}
                        style={[
                            styles.actionButton,
                            { flex: 1, backgroundColor: theme.colors.secondary },
                        ]}
                    >
                        Visual Match
                    </Button>
                </View>
            </View>

            {matchedWish && (
                <View style={styles.scanResultWrapper}>
                    <Surface style={[styles.scanBanner, styles.wishlistBorder]} elevation={1}>
                        <Text variant="titleSmall" style={{ fontWeight: 'bold' }}>
                            On Your Wishlist!
                        </Text>
                        <Text variant="bodySmall" style={{ opacity: 0.85, marginTop: 2 }}>
                            {matchedWish.modelMaker} • {matchedWish.carMake} {matchedWish.model}
                            {matchedWish.targetPrice !== undefined
                                ? ` (Target: $${matchedWish.targetPrice.toFixed(2)})`
                                : ''}
                        </Text>
                        <Button
                            mode="contained"
                            icon="cart-check"
                            compact
                            style={{ marginTop: 8 }}
                            onPress={() => handleAddScannedToCollection(matchedWish.id)}
                        >
                            Bought It! Move to Collection
                        </Button>
                    </Surface>
                </View>
            )}

            {boxScanState && (
                <View style={styles.scanResultWrapper}>
                    <Surface
                        style={[
                            styles.scanBanner,
                            boxScanState.detection.alreadyOwned
                                ? styles.ownedBorder
                                : hasClosestCandidates
                                ? styles.possibleBorder
                                : styles.notOwnedBorder,
                        ]}
                        elevation={1}
                    >
                        <View style={styles.scanBannerHeader}>
                            <View style={{ flex: 1 }}>
                                <Text variant="titleSmall" style={{ fontWeight: 'bold' }}>
                                    {boxScanState.detection.alreadyOwned
                                        ? 'In Your Collection!'
                                        : hasClosestCandidates
                                        ? 'Closest Matches in Collection'
                                        : 'Not in Your Collection Yet'}
                                </Text>
                                <Text variant="bodySmall" style={{ opacity: 0.8, marginTop: 2 }}>
                                    Detected: {boxScanState.detection.modelMaker} •{' '}
                                    {boxScanState.detection.carMake} • {boxScanState.detection.model}
                                    {boxScanState.detection.modelId
                                        ? ` (#${boxScanState.detection.modelId})`
                                        : ''}
                                    {boxScanState.detection.barcode
                                        ? ` • Barcode ${boxScanState.detection.barcode}`
                                        : ''}
                                </Text>
                            </View>
                            <IconButton
                                icon="close"
                                size={20}
                                onPress={() => setBoxScanState(null)}
                            />
                        </View>
                        <Button
                            mode={boxScanState.detection.alreadyOwned ? 'outlined' : 'contained'}
                            icon="plus"
                            compact
                            onPress={() => handleAddScannedToCollection()}
                            style={{ marginTop: 8 }}
                        >
                            {boxScanState.detection.alreadyOwned
                                ? 'Add Another Copy'
                                : 'Add This Car to Collection'}
                        </Button>
                    </Surface>
                </View>
            )}

            {visualResults.length > 0 && (
                <View style={styles.visualHeader}>
                    <Text variant="labelLarge" style={styles.sectionTitle}>
                        Visually Similar Cars (Local TFLite)
                    </Text>
                    <Button compact onPress={() => setVisualResults([])}>
                        Clear
                    </Button>
                </View>
            )}

            <FlatList
                data={activeMatches}
                renderItem={renderMatchItem}
                keyExtractor={item => item.car.id}
                contentContainerStyle={styles.listContent}
                ListEmptyComponent={
                    searchQuery || visualResults.length > 0 || boxScanState ? (
                        <View style={styles.emptyResults}>
                            <Text variant="bodyMedium" style={{ opacity: 0.6 }}>
                                No matching cars in your collection.
                            </Text>
                        </View>
                    ) : (
                        <View style={styles.searchGuide}>
                            <List.Icon icon="magnify-scan" />
                            <Text variant="bodyLarge" style={styles.guideText}>
                                Search by Maker, Make, Car Name, SKU, Barcode, Tag, or Storage Location — or scan any box, barcode, or loose car!
                            </Text>
                        </View>
                    )
                }
            />

            <AutoCropConfirmModal
                visible={!!cropSession}
                imageUri={cropSession?.analysis.uprightImageUri || ''}
                imageWidth={cropSession?.analysis.imageWidth || 1}
                imageHeight={cropSession?.analysis.imageHeight || 1}
                initialRect={
                    cropSession?.analysis.suggestedRect || {
                        x: 0.08,
                        y: 0.12,
                        width: 0.84,
                        height: 0.76,
                    }
                }
                isProcessing={isApplyingCrop}
                onCancel={() => setCropSession(null)}
                onConfirm={handleConfirmCrop}
            />

            <BarcodeScannerModal
                visible={barcodeModalVisible}
                title="Scan Barcode to Search"
                onClose={() => setBarcodeModalVisible(false)}
                onBarcodeScanned={handleLiveBarcodeLookup}
            />

            <ImagePreviewModal
                visible={previewUrls.length > 0}
                imageUrls={previewUrls}
                onDismiss={() => setPreviewUrls([])}
            />
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    appTitle: {
        fontWeight: 'bold',
    },
    searchHeader: {
        padding: 16,
        paddingBottom: 8,
    },
    searchInput: {
        marginBottom: 12,
        backgroundColor: 'transparent',
    },
    actionRow: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    actionButton: {
        borderRadius: 8,
    },
    scanResultWrapper: {
        paddingHorizontal: 16,
        marginBottom: 8,
    },
    scanBanner: {
        padding: 12,
        borderRadius: 12,
    },
    scanBannerHeader: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    wishlistBorder: {
        borderColor: '#FFC107',
        borderWidth: 1.5,
    },
    ownedBorder: {
        borderColor: '#4CAF50',
        borderWidth: 1.5,
    },
    possibleBorder: {
        borderColor: '#FF9800',
        borderWidth: 1.5,
    },
    notOwnedBorder: {
        borderColor: '#2196F3',
        borderWidth: 1.5,
    },
    visualHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 16,
        paddingVertical: 6,
    },
    sectionTitle: {
        fontWeight: 'bold',
        opacity: 0.8,
    },
    cardWrap: {
        paddingHorizontal: 16,
    },
    listContent: {
        paddingTop: 4,
        paddingBottom: 24,
    },
    emptyResults: {
        padding: 36,
        alignItems: 'center',
    },
    searchGuide: {
        padding: 36,
        alignItems: 'center',
        marginTop: 28,
    },
    guideText: {
        textAlign: 'center',
        opacity: 0.6,
        marginTop: 14,
    },
});

export default SearchScreen;
