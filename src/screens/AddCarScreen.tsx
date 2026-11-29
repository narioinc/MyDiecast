import React, { useState, useEffect } from 'react';
import {
    View,
    StyleSheet,
    ScrollView,
    Image,
    FlatList,
    Alert,
    TouchableOpacity,
} from 'react-native';
import {
    TextInput,
    Button,
    Appbar,
    useTheme,
    Surface,
    Portal,
    Dialog,
    Text,
    List,
    Chip,
    Snackbar,
    IconButton,
    Divider,
} from 'react-native-paper';
import { useCollection } from '../context/CollectionContext';
import { useNavigation, useRoute } from '@react-navigation/native';
import ImagePicker, { Image as PickedImage } from 'react-native-image-crop-picker';
import { boxArtDetectionService, BoxArtDetectionResult } from '../services/BoxArtDetectionService';
import {
    KNOWN_SCALES,
    CONDITIONS,
    resolveCanonicalModelMaker,
    resolveCanonicalCarMake,
} from '../constants/diecastCatalog';
import {
    detectDiecastAutoCrop,
    cropImageToNormalizedRect,
    AutoCropAnalysis,
    NormalizedCropRect,
} from '../utils/boxAutoCrop';
import SearchableSelectDialog from '../components/SearchableSelectDialog';
import OutlinedSelectField from '../components/OutlinedSelectField';
import AutoCropConfirmModal from '../components/AutoCropConfirmModal';
import BarcodeScannerModal from '../components/BarcodeScannerModal';
import { SpinningWheelIcon } from '../components/MotorsportAccents';

const YEARS = Array.from({ length: 100 }, (_, i) => (2027 - i).toString());

const AddCarScreen = () => {
    const theme = useTheme();
    const navigation = useNavigation<any>();
    const route = useRoute<any>();
    const {
        cars,
        wishlist,
        addCar,
        updateCar,
        removeWishlistItem,
        modelMakers,
        carMakes,
        storageLocations,
        collectorTags,
        addModelMaker,
        addCarMake,
        addStorageLocation,
        addCollectorTag,
    } = useCollection();

    const editCarId: string | undefined = route.params?.editCarId;
    const fromWishlistId: string | undefined = route.params?.fromWishlistId;
    const prefill = route.params?.prefill;
    const existingCar = editCarId ? cars.find(c => c.id === editCarId) : undefined;

    const initialImages: string[] = existingCar?.images?.length
        ? existingCar.images
        : existingCar?.imageUrl
        ? [existingCar.imageUrl]
        : prefill?.images?.length
        ? prefill.images
        : prefill?.imageUrl
        ? [prefill.imageUrl]
        : [];

    const [modelMaker, setModelMaker] = useState(
        existingCar?.modelMaker || prefill?.modelMaker || ''
    );
    const [carMake, setCarMake] = useState(existingCar?.carMake || prefill?.carMake || '');
    const [model, setModel] = useState(existingCar?.model || prefill?.model || '');
    const [modelId, setModelId] = useState(existingCar?.modelId || prefill?.modelId || '');
    const [barcode, setBarcode] = useState(existingCar?.barcode || prefill?.barcode || '');
    const [scale, setScale] = useState(existingCar?.scale || prefill?.scale || '1:64');
    const [year, setYear] = useState(existingCar?.year || prefill?.year || '');
    const [condition, setCondition] = useState(
        existingCar?.condition || prefill?.condition || 'Mint in Box'
    );
    const [quantity, setQuantity] = useState<number>(existingCar?.quantity ?? 1);
    const [selectedTags, setSelectedTags] = useState<string[]>(
        existingCar?.tags || prefill?.tags || []
    );
    const [customTagInput, setCustomTagInput] = useState('');
    const [storageLocation, setStorageLocation] = useState(
        existingCar?.storageLocation || prefill?.storageLocation || ''
    );
    const [purchasePrice, setPurchasePrice] = useState(
        existingCar?.purchasePrice !== undefined
            ? String(existingCar.purchasePrice)
            : prefill?.purchasePrice !== undefined
            ? String(prefill.purchasePrice)
            : ''
    );
    const [purchaseDate, setPurchaseDate] = useState(
        existingCar?.purchaseDate || new Date().toISOString().slice(0, 10)
    );
    const [store, setStore] = useState(existingCar?.store || '');
    const [notes, setNotes] = useState(existingCar?.notes || prefill?.notes || '');
    const [images, setImages] = useState<string[]>(initialImages);

    const [isScanningBox, setIsScanningBox] = useState(false);
    const [barcodeScannerTarget, setBarcodeScannerTarget] = useState<'form' | 'ocr' | null>(null);
    const [scanStatusLabel, setScanStatusLabel] = useState('Analyzing box art...');
    const [autoCropSession, setAutoCropSession] = useState<{
        mode: 'scan' | 'extraPhoto';
        analysis: AutoCropAnalysis;
    } | null>(null);
    const [isApplyingCrop, setIsApplyingCrop] = useState(false);

    const [savingMode, setSavingMode] = useState<'save' | 'saveNext' | null>(null);
    const [ocrDialogVisible, setOcrDialogVisible] = useState(false);
    const [detectionResult, setDetectionResult] = useState<BoxArtDetectionResult | null>(null);

    // Editable fields inside Box-Art Verification Dialog
    const [editMaker, setEditMaker] = useState('');
    const [editMake, setEditMake] = useState('');
    const [editModel, setEditModel] = useState('');
    const [editScale, setEditScale] = useState('1:64');
    const [editModelId, setEditModelId] = useState('');
    const [editBarcode, setEditBarcode] = useState('');
    const [editYear, setEditYear] = useState('');

    // Picker states
    const [makerPickerVisible, setMakerPickerVisible] = useState(false);
    const [makePickerVisible, setMakePickerVisible] = useState(false);
    const [scalePickerVisible, setScalePickerVisible] = useState(false);
    const [locationPickerVisible, setLocationPickerVisible] = useState(false);
    const [dialogTarget, setDialogTarget] = useState<'form' | 'ocr'>('form');

    const [yearPickerVisible, setYearPickerVisible] = useState(false);
    const [conditionPickerVisible, setConditionPickerVisible] = useState(false);
    const [snackbarMessage, setSnackbarMessage] = useState('');

    useEffect(() => {
        if (existingCar) {
            setModelMaker(
                existingCar.modelMaker === 'Unknown Maker' ? '' : existingCar.modelMaker
            );
            setCarMake(existingCar.carMake === 'Unknown Make' ? '' : existingCar.carMake);
            setModel(existingCar.model);
            setModelId(existingCar.modelId || '');
            setBarcode(existingCar.barcode || '');
            setScale(existingCar.scale || '1:64');
            setYear(existingCar.year || '');
            setCondition(existingCar.condition || 'Mint in Box');
            setQuantity(existingCar.quantity ?? 1);
            setSelectedTags(existingCar.tags || []);
            setStorageLocation(existingCar.storageLocation || '');
            setPurchasePrice(
                existingCar.purchasePrice !== undefined ? String(existingCar.purchasePrice) : ''
            );
            setPurchaseDate(existingCar.purchaseDate || '');
            setStore(existingCar.store || '');
            setNotes(existingCar.notes || '');
            setImages(
                existingCar.images?.length
                    ? existingCar.images
                    : existingCar.imageUrl
                    ? [existingCar.imageUrl]
                    : []
            );
        }
    }, [existingCar]);

    const toggleTag = (tag: string) => {
        setSelectedTags(prev =>
            prev.includes(tag) ? prev.filter(t => t !== tag) : [...prev, tag]
        );
    };

    const handleAddCustomTag = () => {
        const trimmed = customTagInput.trim();
        if (!trimmed) return;
        const added = addCollectorTag(trimmed);
        if (added && !selectedTags.includes(added)) {
            setSelectedTags(prev => [...prev, added]);
        }
        setCustomTagInput('');
    };

    const saveCarRecord = async (stayForNext: boolean) => {
        if (savingMode !== null) return;

        const cleanModel = model.trim();
        if (!cleanModel) {
            Alert.alert('Missing Car Name', 'Please enter the car name/model before saving.');
            return;
        }

        setSavingMode(stayForNext ? 'saveNext' : 'save');
        await new Promise<void>(resolve => setTimeout(resolve, 40));

        try {
            const cleanMaker = modelMaker.trim()
                ? addModelMaker(modelMaker)
                : 'Unknown Maker';
            const cleanMake = carMake.trim() ? addCarMake(carMake) : 'Unknown Make';
            const cleanLocation = storageLocation.trim()
                ? addStorageLocation(storageLocation)
                : undefined;
            const parsedPrice = purchasePrice.trim()
                ? parseFloat(purchasePrice.replace(/[^0-9.]/g, ''))
                : undefined;
            const validPrice =
                parsedPrice !== undefined && !isNaN(parsedPrice) ? parsedPrice : undefined;

            const payload = {
                modelMaker: cleanMaker,
                carMake: cleanMake,
                brand: cleanMake !== 'Unknown Make' ? cleanMake : cleanMaker,
                model: cleanModel,
                modelId: modelId.trim() || undefined,
                barcode: barcode.trim() || undefined,
                scale,
                year: year.trim() || undefined,
                condition,
                quantity,
                tags: selectedTags,
                storageLocation: cleanLocation,
                purchasePrice: validPrice,
                purchaseDate: purchaseDate.trim() || undefined,
                store: store.trim() || undefined,
                notes: notes.trim() || undefined,
                images,
                imageUrl: images[0],
            };

            if (existingCar) {
                await updateCar({ ...existingCar, ...payload });
                setSavingMode(null);
                navigation.goBack();
                return;
            }

            await addCar(payload);

            if (fromWishlistId) {
                removeWishlistItem(fromWishlistId);
            }

            if (stayForNext) {
                setCarMake('');
                setModel('');
                setModelId('');
                setBarcode('');
                setYear('');
                setQuantity(1);
                setSelectedTags([]);
                setPurchasePrice('');
                setNotes('');
                setImages([]);
                setDetectionResult(null);
                setSavingMode(null);
                setSnackbarMessage(
                    `Saved ${
                        cleanMake !== 'Unknown Make' ? cleanMake + ' ' : ''
                    }${cleanModel}! Ready for next car.`
                );
            } else {
                setSavingMode(null);
                navigation.goBack();
            }
        } catch (err) {
            console.error('Failed saving car:', err);
            setSavingMode(null);
            Alert.alert('Save Error', 'Failed to save car to collection.');
        }
    };

    const runDetectionOnCroppedPath = async (croppedPath: string) => {
        setImages(prev => [croppedPath, ...prev.filter(u => u !== croppedPath)]);
        setScanStatusLabel('Detecting maker, car, SKU & barcode...');
        setIsScanningBox(true);
        try {
            const result = await boxArtDetectionService.analyzeBoxArt(croppedPath, cars, wishlist);
            setDetectionResult(result);

            setEditMaker(
                result.modelMaker !== 'Unknown Maker' ? result.modelMaker : modelMaker
            );
            setEditMake(result.carMake !== 'Unknown Make' ? result.carMake : '');
            setEditModel(result.model !== 'Unknown Model' ? result.model : '');
            setEditScale(result.scale || '1:64');
            setEditModelId(result.modelId || '');
            setEditBarcode(result.barcode || barcode);
            setEditYear(result.year || '');

            setOcrDialogVisible(true);
        } catch (e) {
            console.error('Box-art detection failed', e);
            Alert.alert('Scan Error', 'Could not analyze box art image.');
        } finally {
            setIsScanningBox(false);
        }
    };

    const handleCapturePhoto = async (useCamera: boolean, mode: 'scan' | 'extraPhoto') => {
        try {
            const options = {
                mediaType: 'photo' as const,
                cropping: false,
                compressImageMaxWidth: 1400,
                compressImageMaxHeight: 1400,
                compressImageQuality: 0.92,
                forceJpg: true,
            };

            const image = useCamera
                ? await ImagePicker.openCamera(options)
                : await ImagePicker.openPicker(options);

            if (image) {
                const rawPath = (image as PickedImage).path;
                setScanStatusLabel('Auto-cropping photo...');
                setIsScanningBox(true);
                try {
                    const cropAnalysis = await detectDiecastAutoCrop(rawPath);
                    setIsScanningBox(false);
                    setAutoCropSession({ mode, analysis: cropAnalysis });
                } catch {
                    setIsScanningBox(false);
                    if (mode === 'extraPhoto') {
                        setImages(prev => [...prev, rawPath]);
                    } else {
                        await runDetectionOnCroppedPath(rawPath);
                    }
                }
            }
        } catch (error: any) {
            if (error.code !== 'E_PICKER_CANCELLED') {
                console.error('Capture Error: ', error);
            }
        }
    };

    const handleConfirmAutoCrop = async (finalRect: NormalizedCropRect) => {
        if (!autoCropSession) return;
        const { mode, analysis } = autoCropSession;
        setIsApplyingCrop(true);
        try {
            const croppedUri = await cropImageToNormalizedRect(
                analysis.uprightImageUri,
                finalRect
            );
            setAutoCropSession(null);
            setIsApplyingCrop(false);
            if (mode === 'extraPhoto') {
                setImages(prev => [...prev, croppedUri]);
            } else {
                await runDetectionOnCroppedPath(croppedUri);
            }
        } catch (e) {
            console.error('Crop apply failed:', e);
            const fallbackUri = analysis.uprightImageUri;
            setAutoCropSession(null);
            setIsApplyingCrop(false);
            if (mode === 'extraPhoto') {
                setImages(prev => [...prev, fallbackUri]);
            } else {
                await runDetectionOnCroppedPath(fallbackUri);
            }
        }
    };

    const removePhotoAt = (idx: number) => {
        setImages(prev => prev.filter((_, i) => i !== idx));
    };

    const handleScanBarcode = (target: 'form' | 'ocr') => {
        setBarcodeScannerTarget(target);
    };

    const handleLiveBarcodeScanned = (code: string) => {
        if (barcodeScannerTarget === 'ocr') {
            setEditBarcode(code);
        } else {
            setBarcode(code);
        }
        setBarcodeScannerTarget(null);
        setSnackbarMessage(`Barcode scanned: ${code}`);
    };

    const confirmOCR = () => {
        if (editMaker.trim()) {
            const canonicalMaker =
                resolveCanonicalModelMaker(editMaker) || editMaker.trim();
            setModelMaker(canonicalMaker);
        }
        if (editMake.trim()) {
            const canonicalMake = resolveCanonicalCarMake(editMake) || editMake.trim();
            setCarMake(canonicalMake);
        }
        if (editModel.trim()) {
            setModel(editModel.trim());
        }
        if (editScale) {
            setScale(editScale);
        }
        setModelId(editModelId.trim());
        if (editBarcode.trim()) {
            setBarcode(editBarcode.trim());
        }
        if (editYear.trim()) {
            setYear(editYear.trim());
        }
        setOcrDialogVisible(false);
    };

    const openMakerPicker = (target: 'form' | 'ocr') => {
        setDialogTarget(target);
        setMakerPickerVisible(true);
    };

    const openMakePicker = (target: 'form' | 'ocr') => {
        setDialogTarget(target);
        setMakePickerVisible(true);
    };

    const openScalePicker = (target: 'form' | 'ocr') => {
        setDialogTarget(target);
        setScalePickerVisible(true);
    };

    const canSave =
        model.trim().length > 0 &&
        (modelMaker.trim().length > 0 || carMake.trim().length > 0);

    const isSubPickerOpen =
        makerPickerVisible ||
        makePickerVisible ||
        scalePickerVisible ||
        barcodeScannerTarget !== null;

    return (
        <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
            <Appbar.Header>
                <Appbar.BackAction
                    onPress={() => navigation.goBack()}
                    disabled={savingMode !== null}
                />
                <Appbar.Content title={existingCar ? 'Edit Diecast' : 'Add New Car'} />
            </Appbar.Header>

            <ScrollView
                contentContainerStyle={styles.scrollContent}
                keyboardShouldPersistTaps="handled"
            >
                {/* Box Art & Multi-Photo Capture Card */}
                <Surface
                    style={[
                        styles.scanBanner,
                        { backgroundColor: theme.colors.secondaryContainer },
                    ]}
                    elevation={1}
                >
                    <View style={styles.scanBannerTextCol}>
                        <Text
                            variant="titleSmall"
                            style={{
                                color: theme.colors.onSecondaryContainer,
                                fontWeight: 'bold',
                            }}
                        >
                            Scan Box Art or Car Photo (On-Device AI)
                        </Text>
                        <Text
                            variant="bodySmall"
                            style={{
                                color: theme.colors.onSecondaryContainer,
                                opacity: 0.85,
                                marginTop: 2,
                            }}
                        >
                            Auto-crops for confirmation, extracts Maker, Car Make, Name, SKU & Barcode, and supports multiple photos (box + loose car).
                        </Text>
                    </View>

                    {images.length > 0 ? (
                        <View style={styles.photoGallerySection}>
                            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                                <View style={styles.photoStripRow}>
                                    {images.map((uri, idx) => (
                                        <View key={`${uri}-${idx}`} style={styles.thumbItem}>
                                            <Image source={{ uri }} style={styles.thumbImage} />
                                            {idx === 0 ? (
                                                <View style={styles.primaryTag}>
                                                    <Text style={styles.primaryTagText}>Main</Text>
                                                </View>
                                            ) : null}
                                            <TouchableOpacity
                                                style={styles.removeThumbBtn}
                                                onPress={() => removePhotoAt(idx)}
                                            >
                                                <Text style={styles.removeThumbText}>✕</Text>
                                            </TouchableOpacity>
                                        </View>
                                    ))}
                                    <TouchableOpacity
                                        style={[
                                            styles.addExtraPhotoBox,
                                            { borderColor: theme.colors.outline },
                                        ]}
                                        onPress={() => handleCapturePhoto(true, 'extraPhoto')}
                                    >
                                        <IconButton icon="camera-plus-outline" size={24} />
                                        <Text variant="labelSmall">Add Angle</Text>
                                    </TouchableOpacity>
                                </View>
                            </ScrollView>
                        </View>
                    ) : null}

                    {isScanningBox ? (
                        <View style={styles.scanningRow}>
                            <SpinningWheelIcon size={20} />
                            <Text variant="labelMedium" style={{ marginLeft: 8 }}>
                                {scanStatusLabel}
                            </Text>
                        </View>
                    ) : (
                        <View style={styles.scanActionRow}>
                            <Button
                                icon="camera-enhance"
                                mode="contained"
                                style={styles.flexButton}
                                disabled={savingMode !== null}
                                onPress={() => handleCapturePhoto(true, 'scan')}
                            >
                                {images.length > 0 ? 'Rescan Box' : 'Scan Box'}
                            </Button>
                            <Button
                                icon="image-search-outline"
                                mode="outlined"
                                style={styles.flexButton}
                                disabled={savingMode !== null}
                                onPress={() => handleCapturePhoto(false, 'scan')}
                            >
                                From Gallery
                            </Button>
                        </View>
                    )}
                </Surface>

                {/* Car Details Form */}
                <Surface style={styles.surface} elevation={1}>
                    <View style={styles.inputContainer}>
                        <OutlinedSelectField
                            label="Model Maker (e.g., MINI GT, Pop Race)"
                            value={modelMaker}
                            placeholder="Select MINI GT, Pop Race, Hot Wheels..."
                            onPress={() => openMakerPicker('form')}
                        />

                        <OutlinedSelectField
                            label="Car Manufacturer (e.g., Mercedes-Benz, Ferrari)"
                            value={carMake}
                            placeholder="Select Mercedes-Benz, Ferrari, Porsche..."
                            onPress={() => openMakePicker('form')}
                        />

                        <TextInput
                            label="Car Name / Model (e.g., 190E Evo II, F40)"
                            value={model}
                            onChangeText={setModel}
                            style={styles.input}
                            mode="outlined"
                        />

                        <TextInput
                            label="Model ID / Box SKU (e.g., MGT00542, PR640098)"
                            value={modelId}
                            onChangeText={setModelId}
                            style={styles.input}
                            mode="outlined"
                            autoCapitalize="characters"
                        />

                        <View style={styles.barcodeRow}>
                            <TextInput
                                label="Barcode (UPC/EAN) — Enter or Scan"
                                value={barcode}
                                onChangeText={setBarcode}
                                style={styles.barcodeInput}
                                mode="outlined"
                                keyboardType="number-pad"
                                placeholder="e.g. 4895183675215"
                                right={
                                    barcode ? (
                                        <TextInput.Icon
                                            icon="close"
                                            onPress={() => setBarcode('')}
                                        />
                                    ) : undefined
                                }
                            />
                            <Button
                                mode="contained-tonal"
                                icon="barcode-scan"
                                disabled={savingMode !== null}
                                onPress={() => handleScanBarcode('form')}
                                style={styles.barcodeScanBtn}
                                contentStyle={styles.barcodeScanBtnContent}
                            >
                                Scan
                            </Button>
                        </View>

                        <View style={styles.row}>
                            <View style={styles.halfColLeft}>
                                <OutlinedSelectField
                                    label="Scale"
                                    value={scale}
                                    onPress={() => openScalePicker('form')}
                                />
                            </View>
                            <View style={styles.halfColRight}>
                                <OutlinedSelectField
                                    label="Year (Optional)"
                                    value={year}
                                    placeholder="Select year"
                                    rightIcon="calendar"
                                    onPress={() => setYearPickerVisible(true)}
                                />
                            </View>
                        </View>

                        <View style={styles.row}>
                            <View style={styles.halfColLeft}>
                                <OutlinedSelectField
                                    label="Condition"
                                    value={condition}
                                    onPress={() => setConditionPickerVisible(true)}
                                />
                            </View>
                            <View style={[styles.halfColRight, styles.qtyBox, { borderColor: theme.colors.outline }]}>
                                <Text variant="labelSmall" style={styles.qtyLabel}>
                                    Quantity
                                </Text>
                                <View style={styles.qtyControls}>
                                    <IconButton
                                        icon="minus"
                                        size={18}
                                        onPress={() => setQuantity(q => Math.max(1, q - 1))}
                                        style={styles.qtyIconBtn}
                                    />
                                    <Text variant="titleMedium" style={styles.qtyValue}>
                                        {quantity}
                                    </Text>
                                    <IconButton
                                        icon="plus"
                                        size={18}
                                        onPress={() => setQuantity(q => q + 1)}
                                        style={styles.qtyIconBtn}
                                    />
                                </View>
                            </View>
                        </View>

                        <OutlinedSelectField
                            label="Storage Location (Optional)"
                            value={storageLocation}
                            placeholder="Display Case A, Desk, Storage Bin..."
                            rightIcon="map-marker-outline"
                            onPress={() => setLocationPickerVisible(true)}
                        />

                        {/* Collector Tags */}
                        <View style={styles.tagsSection}>
                            <Text variant="labelMedium" style={styles.sectionSubLabel}>
                                Collector Tags
                            </Text>
                            <View style={styles.tagsWrap}>
                                {collectorTags.map(tag => (
                                    <Chip
                                        key={tag}
                                        compact
                                        selected={selectedTags.includes(tag)}
                                        onPress={() => toggleTag(tag)}
                                        style={styles.tagChip}
                                    >
                                        {tag}
                                    </Chip>
                                ))}
                            </View>
                            <View style={styles.customTagRow}>
                                <TextInput
                                    label="Add custom tag..."
                                    value={customTagInput}
                                    onChangeText={setCustomTagInput}
                                    mode="outlined"
                                    dense
                                    style={styles.customTagInput}
                                    onSubmitEditing={handleAddCustomTag}
                                />
                                <Button
                                    mode="contained-tonal"
                                    compact
                                    onPress={handleAddCustomTag}
                                    disabled={!customTagInput.trim()}
                                >
                                    Add
                                </Button>
                            </View>
                        </View>

                        <Divider style={styles.sectionDivider} />

                        {/* Spend & Purchase Tracking */}
                        <Text variant="labelMedium" style={styles.sectionSubLabel}>
                            Purchase & Spend Info (Optional)
                        </Text>
                        <View style={styles.row}>
                            <TextInput
                                label="Price"
                                value={purchasePrice}
                                onChangeText={setPurchasePrice}
                                style={[styles.input, styles.halfColLeft]}
                                mode="outlined"
                                keyboardType="decimal-pad"
                                placeholder="e.g. 14.99"
                            />
                            <TextInput
                                label="Date (YYYY-MM-DD)"
                                value={purchaseDate}
                                onChangeText={setPurchaseDate}
                                style={[styles.input, styles.halfColRight]}
                                mode="outlined"
                            />
                        </View>

                        <TextInput
                            label="Store / Seller (e.g., Target, Hobby Shop, eBay)"
                            value={store}
                            onChangeText={setStore}
                            style={styles.input}
                            mode="outlined"
                        />

                        <TextInput
                            label="Notes (Livery, Chase details, Wheel swap...)"
                            value={notes}
                            onChangeText={setNotes}
                            multiline
                            numberOfLines={3}
                            style={styles.input}
                            mode="outlined"
                        />
                    </View>

                    <Button
                        mode="contained"
                        icon={savingMode === 'save' ? undefined : 'fire'}
                        loading={savingMode === 'save'}
                        disabled={!canSave || savingMode === 'saveNext'}
                        onPress={() => saveCarRecord(false)}
                        style={styles.button}
                    >
                        {savingMode === 'save'
                            ? existingCar
                                ? 'Saving Changes...'
                                : 'Adding to Collection...'
                            : existingCar
                            ? 'Save Changes'
                            : 'Add to Collection'}
                    </Button>

                    {!existingCar && (
                        <Button
                            mode="outlined"
                            icon={savingMode === 'saveNext' ? undefined : 'plus-box-multiple'}
                            loading={savingMode === 'saveNext'}
                            disabled={!canSave || savingMode === 'save'}
                            onPress={() => saveCarRecord(true)}
                            style={styles.secondaryButton}
                        >
                            {savingMode === 'saveNext'
                                ? 'Saving Car...'
                                : 'Save & Add Next Car'}
                        </Button>
                    )}
                </Surface>
            </ScrollView>

            {/* Live Viewfinder Barcode Scanner with Targeting Bounding Box */}
            <BarcodeScannerModal
                visible={barcodeScannerTarget !== null}
                onClose={() => setBarcodeScannerTarget(null)}
                onBarcodeScanned={handleLiveBarcodeScanned}
            />

            {/* Interactive Auto-Crop Confirmation Modal */}
            <AutoCropConfirmModal
                visible={!!autoCropSession}
                imageUri={autoCropSession?.analysis.uprightImageUri || ''}
                imageWidth={autoCropSession?.analysis.imageWidth || 1}
                imageHeight={autoCropSession?.analysis.imageHeight || 1}
                initialRect={
                    autoCropSession?.analysis.suggestedRect || {
                        x: 0.08,
                        y: 0.12,
                        width: 0.84,
                        height: 0.76,
                    }
                }
                isProcessing={isApplyingCrop}
                onCancel={() => setAutoCropSession(null)}
                onConfirm={handleConfirmAutoCrop}
            />

            {/* Box Art Verification Dialog */}
            <Portal>
                <Dialog
                    visible={ocrDialogVisible && !isSubPickerOpen}
                    onDismiss={() => setOcrDialogVisible(false)}
                >
                    <Dialog.Title>Box Art Detected</Dialog.Title>
                    <Dialog.Content>
                        <ScrollView style={styles.dialogScroll} keyboardShouldPersistTaps="handled">
                            {detectionResult?.alreadyOwned && detectionResult.ownedMatches[0] && (
                                <Surface
                                    style={[
                                        styles.ownedWarningBox,
                                        { backgroundColor: theme.colors.errorContainer },
                                    ]}
                                    elevation={0}
                                >
                                    <Text
                                        variant="labelLarge"
                                        style={{
                                            color: theme.colors.onErrorContainer,
                                            fontWeight: 'bold',
                                        }}
                                    >
                                        Already in Your Collection!
                                    </Text>
                                    <Text
                                        variant="bodySmall"
                                        style={{
                                            color: theme.colors.onErrorContainer,
                                            marginTop: 2,
                                        }}
                                    >
                                        Matched: {detectionResult.ownedMatches[0].car.modelMaker} •{' '}
                                        {detectionResult.ownedMatches[0].car.carMake}{' '}
                                        {detectionResult.ownedMatches[0].car.model}
                                    </Text>
                                </Surface>
                            )}

                            <Text variant="bodySmall" style={styles.dialogSubtext}>
                                Verify or adjust the details extracted by local{' '}
                                {detectionResult?.detectionSource === 'ocr+visual'
                                    ? 'OCR + Visual AI'
                                    : detectionResult?.detectionSource === 'visual'
                                    ? 'Visual AI'
                                    : 'Box OCR'}
                                :
                            </Text>

                            <OutlinedSelectField
                                dense
                                label="Model Maker (e.g., MINI GT, Pop Race)"
                                value={editMaker}
                                placeholder="Tap to choose Model Maker"
                                onPress={() => openMakerPicker('ocr')}
                            />

                            <OutlinedSelectField
                                dense
                                label="Car Manufacturer (e.g., Mercedes-Benz, Ferrari)"
                                value={editMake}
                                placeholder="Tap to choose Car Manufacturer"
                                onPress={() => openMakePicker('ocr')}
                            />

                            <TextInput
                                label="Car Name / Model"
                                value={editModel}
                                onChangeText={setEditModel}
                                mode="outlined"
                                dense
                                style={styles.dialogInput}
                            />

                            {detectionResult && detectionResult.candidateLines.length > 0 && (
                                <View style={styles.chipsSection}>
                                    <Text variant="labelSmall" style={styles.chipsHint}>
                                        Tap box text to use as Car Name:
                                    </Text>
                                    <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                                        <View style={styles.chipsRow}>
                                            {detectionResult.candidateLines.map((line, idx) => (
                                                <Chip
                                                    key={`${line}-${idx}`}
                                                    compact
                                                    onPress={() => setEditModel(line)}
                                                    style={styles.ocrChip}
                                                >
                                                    {line}
                                                </Chip>
                                            ))}
                                        </View>
                                    </ScrollView>
                                </View>
                            )}

                            <View style={styles.row}>
                                <View style={styles.halfColLeft}>
                                    <OutlinedSelectField
                                        dense
                                        label="Scale"
                                        value={editScale}
                                        onPress={() => openScalePicker('ocr')}
                                    />
                                </View>

                                <TextInput
                                    label="Model ID / SKU"
                                    value={editModelId}
                                    onChangeText={setEditModelId}
                                    mode="outlined"
                                    dense
                                    autoCapitalize="characters"
                                    style={[styles.dialogInput, styles.halfColRight]}
                                />
                            </View>

                            <View style={styles.barcodeDialogRow}>
                                <TextInput
                                    label="Barcode (UPC/EAN)"
                                    value={editBarcode}
                                    onChangeText={setEditBarcode}
                                    mode="outlined"
                                    dense
                                    keyboardType="number-pad"
                                    placeholder="Enter or scan barcode"
                                    style={styles.barcodeDialogInput}
                                    right={
                                        <TextInput.Icon
                                            icon="barcode-scan"
                                            onPress={() => handleScanBarcode('ocr')}
                                        />
                                    }
                                />
                            </View>
                        </ScrollView>
                    </Dialog.Content>
                    <Dialog.Actions>
                        <Button onPress={() => setOcrDialogVisible(false)}>Cancel</Button>
                        <Button mode="contained" onPress={confirmOCR}>
                            Apply Details
                        </Button>
                    </Dialog.Actions>
                </Dialog>

                <Dialog
                    visible={scalePickerVisible}
                    onDismiss={() => setScalePickerVisible(false)}
                >
                    <Dialog.Title>Select Scale</Dialog.Title>
                    <Dialog.Content style={styles.pickerDialogContent}>
                        <FlatList
                            data={KNOWN_SCALES}
                            keyExtractor={item => item}
                            renderItem={({ item }) => (
                                <List.Item
                                    title={item}
                                    onPress={() => {
                                        if (dialogTarget === 'form') setScale(item);
                                        else setEditScale(item);
                                        setScalePickerVisible(false);
                                    }}
                                />
                            )}
                        />
                    </Dialog.Content>
                    <Dialog.Actions>
                        <Button onPress={() => setScalePickerVisible(false)}>Cancel</Button>
                    </Dialog.Actions>
                </Dialog>

                <Dialog
                    visible={conditionPickerVisible}
                    onDismiss={() => setConditionPickerVisible(false)}
                >
                    <Dialog.Title>Select Condition</Dialog.Title>
                    <Dialog.Content style={styles.pickerDialogContent}>
                        <FlatList
                            data={CONDITIONS}
                            keyExtractor={item => item}
                            renderItem={({ item }) => (
                                <List.Item
                                    title={item}
                                    onPress={() => {
                                        setCondition(item);
                                        setConditionPickerVisible(false);
                                    }}
                                />
                            )}
                        />
                    </Dialog.Content>
                    <Dialog.Actions>
                        <Button onPress={() => setConditionPickerVisible(false)}>Cancel</Button>
                    </Dialog.Actions>
                </Dialog>

                <Dialog
                    visible={yearPickerVisible}
                    onDismiss={() => setYearPickerVisible(false)}
                >
                    <Dialog.Title>Select Year</Dialog.Title>
                    <Dialog.Content style={styles.pickerDialogContent}>
                        <List.Item
                            title="Clear Year"
                            onPress={() => {
                                setYear('');
                                setYearPickerVisible(false);
                            }}
                        />
                        <FlatList
                            data={YEARS}
                            keyExtractor={item => item}
                            renderItem={({ item }) => (
                                <List.Item
                                    title={item}
                                    onPress={() => {
                                        setYear(item);
                                        setYearPickerVisible(false);
                                    }}
                                />
                            )}
                        />
                    </Dialog.Content>
                    <Dialog.Actions>
                        <Button onPress={() => setYearPickerVisible(false)}>Cancel</Button>
                    </Dialog.Actions>
                </Dialog>
            </Portal>

            <SearchableSelectDialog
                visible={makerPickerVisible}
                title="Select Model Maker"
                placeholder="Search MINI GT, Pop Race, Inno64..."
                options={modelMakers}
                selectedValue={dialogTarget === 'form' ? modelMaker : editMaker}
                resolveAlias={resolveCanonicalModelMaker}
                onSelect={val => {
                    const canonical = resolveCanonicalModelMaker(val) || val;
                    if (dialogTarget === 'form') setModelMaker(canonical);
                    else setEditMaker(canonical);
                }}
                onDismiss={() => setMakerPickerVisible(false)}
            />

            <SearchableSelectDialog
                visible={makePickerVisible}
                title="Select Car Manufacturer"
                placeholder="Search Mercedes-Benz, Ferrari, Porsche..."
                options={carMakes}
                selectedValue={dialogTarget === 'form' ? carMake : editMake}
                resolveAlias={resolveCanonicalCarMake}
                onSelect={val => {
                    const canonical = resolveCanonicalCarMake(val) || val;
                    if (dialogTarget === 'form') setCarMake(canonical);
                    else setEditMake(canonical);
                }}
                onDismiss={() => setMakePickerVisible(false)}
            />

            <SearchableSelectDialog
                visible={locationPickerVisible}
                title="Select Storage Location"
                placeholder="Display Case A, Wall Pegboard, Bin #1..."
                options={storageLocations}
                selectedValue={storageLocation}
                onSelect={val => setStorageLocation(val)}
                onDismiss={() => setLocationPickerVisible(false)}
            />

            <Snackbar
                visible={!!snackbarMessage}
                onDismiss={() => setSnackbarMessage('')}
                duration={3000}
            >
                {snackbarMessage}
            </Snackbar>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    scrollContent: {
        padding: 16,
        paddingBottom: 36,
    },
    scanBanner: {
        padding: 14,
        borderRadius: 12,
        marginBottom: 14,
    },
    scanBannerTextCol: {
        marginBottom: 10,
    },
    photoGallerySection: {
        marginBottom: 12,
    },
    photoStripRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
    },
    thumbItem: {
        width: 96,
        height: 96,
        borderRadius: 10,
        overflow: 'hidden',
    },
    thumbImage: {
        width: '100%',
        height: '100%',
        resizeMode: 'cover',
    },
    primaryTag: {
        position: 'absolute',
        left: 4,
        bottom: 4,
        backgroundColor: 'rgba(0,0,0,0.68)',
        paddingHorizontal: 6,
        paddingVertical: 1,
        borderRadius: 4,
    },
    primaryTagText: {
        color: '#FFFFFF',
        fontSize: 10,
        fontWeight: 'bold',
    },
    removeThumbBtn: {
        position: 'absolute',
        right: 4,
        top: 4,
        width: 22,
        height: 22,
        borderRadius: 11,
        backgroundColor: 'rgba(0,0,0,0.7)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    removeThumbText: {
        color: '#FFFFFF',
        fontSize: 11,
        fontWeight: 'bold',
    },
    addExtraPhotoBox: {
        width: 96,
        height: 96,
        borderRadius: 10,
        borderWidth: 1,
        borderStyle: 'dashed',
        justifyContent: 'center',
        alignItems: 'center',
    },
    scanActionRow: {
        flexDirection: 'row',
        gap: 8,
    },
    scanningRow: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 6,
    },
    surface: {
        padding: 16,
        borderRadius: 12,
    },
    flexButton: {
        flex: 1,
    },
    inputContainer: {
        marginBottom: 8,
    },
    input: {
        marginBottom: 14,
    },
    row: {
        flexDirection: 'row',
        alignItems: 'flex-start',
    },
    halfColLeft: {
        flex: 1,
        marginRight: 8,
    },
    halfColRight: {
        flex: 1,
    },
    barcodeRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 14,
        gap: 8,
    },
    barcodeInput: {
        flex: 1,
    },
    barcodeScanBtn: {
        marginTop: 6,
        borderRadius: 8,
    },
    barcodeScanBtnContent: {
        height: 48,
    },
    barcodeDialogRow: {
        marginBottom: 10,
    },
    barcodeDialogInput: {
        width: '100%',
    },
    qtyBox: {
        borderWidth: 1,
        borderRadius: 6,
        minHeight: 56,
        paddingHorizontal: 10,
        paddingVertical: 4,
        marginBottom: 14,
        justifyContent: 'center',
    },
    qtyLabel: {
        opacity: 0.7,
    },
    qtyControls: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    qtyIconBtn: {
        margin: 0,
    },
    qtyValue: {
        fontWeight: 'bold',
    },
    tagsSection: {
        marginBottom: 10,
    },
    sectionSubLabel: {
        opacity: 0.75,
        marginBottom: 8,
    },
    tagsWrap: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 6,
        marginBottom: 8,
    },
    tagChip: {
        marginBottom: 2,
    },
    customTagRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    customTagInput: {
        flex: 1,
    },
    sectionDivider: {
        marginVertical: 14,
    },
    button: {
        marginTop: 4,
        borderRadius: 8,
    },
    secondaryButton: {
        marginTop: 10,
        borderRadius: 8,
    },
    dialogScroll: {
        maxHeight: 380,
    },
    dialogSubtext: {
        marginBottom: 12,
        opacity: 0.75,
    },
    dialogInput: {
        marginBottom: 10,
    },
    pickerDialogContent: {
        maxHeight: 300,
        paddingHorizontal: 0,
    },
    ownedWarningBox: {
        padding: 10,
        borderRadius: 8,
        marginBottom: 12,
    },
    chipsSection: {
        marginBottom: 12,
    },
    chipsHint: {
        opacity: 0.7,
        marginBottom: 6,
    },
    chipsRow: {
        flexDirection: 'row',
        gap: 6,
    },
    ocrChip: {
        marginRight: 4,
    },
});

export default AddCarScreen;
