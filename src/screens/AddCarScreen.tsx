import React, { useState, useEffect } from 'react';
import { View, StyleSheet, ScrollView, Image, FlatList, Alert } from 'react-native';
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
    ActivityIndicator,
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

const YEARS = Array.from({ length: 100 }, (_, i) => (2027 - i).toString());

const AddCarScreen = () => {
    const theme = useTheme();
    const navigation = useNavigation<any>();
    const route = useRoute<any>();
    const { cars, addCar, updateCar, modelMakers, carMakes, addModelMaker, addCarMake } =
        useCollection();

    const editCarId: string | undefined = route.params?.editCarId;
    const prefill = route.params?.prefill;
    const existingCar = editCarId ? cars.find(c => c.id === editCarId) : undefined;

    const [modelMaker, setModelMaker] = useState(
        existingCar?.modelMaker || prefill?.modelMaker || ''
    );
    const [carMake, setCarMake] = useState(existingCar?.carMake || prefill?.carMake || '');
    const [model, setModel] = useState(existingCar?.model || prefill?.model || '');
    const [modelId, setModelId] = useState(existingCar?.modelId || prefill?.modelId || '');
    const [scale, setScale] = useState(existingCar?.scale || prefill?.scale || '1:64');
    const [year, setYear] = useState(existingCar?.year || prefill?.year || '');
    const [condition, setCondition] = useState(existingCar?.condition || 'Mint in Box');
    const [notes, setNotes] = useState(existingCar?.notes || '');
    const [imageUri, setImageUri] = useState<string | null>(
        existingCar?.imageUrl || prefill?.imageUrl || null
    );

    const [isScanningBox, setIsScanningBox] = useState(false);
    const [scanStatusLabel, setScanStatusLabel] = useState('Analyzing box art...');
    const [autoCropSession, setAutoCropSession] = useState<AutoCropAnalysis | null>(null);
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
    const [editYear, setEditYear] = useState('');

    // Picker states (shared cleanly between main form and OCR verification dialog)
    const [makerPickerVisible, setMakerPickerVisible] = useState(false);
    const [makePickerVisible, setMakePickerVisible] = useState(false);
    const [scalePickerVisible, setScalePickerVisible] = useState(false);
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
            setScale(existingCar.scale || '1:64');
            setYear(existingCar.year || '');
            setCondition(existingCar.condition || 'Mint in Box');
            setNotes(existingCar.notes || '');
            setImageUri(existingCar.imageUrl || null);
        }
    }, [existingCar]);

    const saveCarRecord = async (stayForNext: boolean) => {
        if (savingMode !== null) return;

        const cleanModel = model.trim();
        if (!cleanModel) {
            Alert.alert('Missing Car Name', 'Please enter the car name/model before saving.');
            return;
        }

        setSavingMode(stayForNext ? 'saveNext' : 'save');
        // Allow spinner frame to paint immediately before synchronous image/TFLite work runs
        await new Promise<void>(resolve => setTimeout(resolve, 40));

        try {
            const cleanMaker = modelMaker.trim()
                ? addModelMaker(modelMaker)
                : 'Unknown Maker';
            const cleanMake = carMake.trim() ? addCarMake(carMake) : 'Unknown Make';

            if (existingCar) {
                await updateCar({
                    ...existingCar,
                    modelMaker: cleanMaker,
                    carMake: cleanMake,
                    brand: cleanMake !== 'Unknown Make' ? cleanMake : cleanMaker,
                    model: cleanModel,
                    modelId: modelId.trim() || undefined,
                    scale,
                    year: year.trim() || undefined,
                    condition,
                    notes: notes.trim() || undefined,
                    imageUrl: imageUri || undefined,
                });
                setSavingMode(null);
                navigation.goBack();
                return;
            }

            await addCar({
                modelMaker: cleanMaker,
                carMake: cleanMake,
                brand: cleanMake !== 'Unknown Make' ? cleanMake : cleanMaker,
                model: cleanModel,
                modelId: modelId.trim() || undefined,
                scale,
                year: year.trim() || undefined,
                condition,
                notes: notes.trim() || undefined,
                imageUrl: imageUri || undefined,
            });

            if (stayForNext) {
                setCarMake('');
                setModel('');
                setModelId('');
                setYear('');
                setNotes('');
                setImageUri(null);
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
        setImageUri(croppedPath);
        setScanStatusLabel('Detecting maker, car & SKU...');
        setIsScanningBox(true);
        try {
            const result = await boxArtDetectionService.analyzeBoxArt(croppedPath, cars);
            setDetectionResult(result);

            setEditMaker(
                result.modelMaker !== 'Unknown Maker' ? result.modelMaker : modelMaker
            );
            setEditMake(result.carMake !== 'Unknown Make' ? result.carMake : '');
            setEditModel(result.model !== 'Unknown Model' ? result.model : '');
            setEditScale(result.scale || '1:64');
            setEditModelId(result.modelId || '');
            setEditYear(result.year || '');

            setOcrDialogVisible(true);
        } catch (e) {
            console.error('Box-art detection failed', e);
            Alert.alert('Scan Error', 'Could not analyze box art image.');
        } finally {
            setIsScanningBox(false);
        }
    };

    const handleScanBox = async (useCamera: boolean) => {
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
                setScanStatusLabel('Auto-cropping box art...');
                setIsScanningBox(true);
                try {
                    const cropAnalysis = await detectDiecastAutoCrop(rawPath);
                    setIsScanningBox(false);
                    setAutoCropSession(cropAnalysis);
                } catch {
                    // Fallback directly to raw image if auto-crop decoding fails (e.g. mocked path in tests)
                    setIsScanningBox(false);
                    await runDetectionOnCroppedPath(rawPath);
                }
            }
        } catch (error: any) {
            if (error.code !== 'E_PICKER_CANCELLED') {
                console.error('ScanBox Error: ', error);
            }
        }
    };

    const handleConfirmAutoCrop = async (finalRect: NormalizedCropRect) => {
        if (!autoCropSession) return;
        setIsApplyingCrop(true);
        try {
            const croppedUri = await cropImageToNormalizedRect(
                autoCropSession.uprightImageUri,
                finalRect
            );
            setAutoCropSession(null);
            setIsApplyingCrop(false);
            await runDetectionOnCroppedPath(croppedUri);
        } catch (e) {
            console.error('Crop apply failed:', e);
            const fallbackUri = autoCropSession.uprightImageUri;
            setAutoCropSession(null);
            setIsApplyingCrop(false);
            await runDetectionOnCroppedPath(fallbackUri);
        }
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
        makerPickerVisible || makePickerVisible || scalePickerVisible;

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
                {/* Box Art & Photo Capture Card */}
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
                            Auto-crops box art for your confirmation, then detects MINI GT, Pop Race, Car Make & Name offline.
                        </Text>
                    </View>

                    {imageUri ? (
                        <View style={styles.scannedPreviewWrapper}>
                            <Image source={{ uri: imageUri }} style={styles.scannedPreview} />
                        </View>
                    ) : null}

                    {isScanningBox ? (
                        <View style={styles.scanningRow}>
                            <ActivityIndicator size="small" />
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
                                onPress={() => handleScanBox(true)}
                            >
                                {imageUri ? 'Rescan Box' : 'Scan Box'}
                            </Button>
                            <Button
                                icon="image-search-outline"
                                mode="outlined"
                                style={styles.flexButton}
                                disabled={savingMode !== null}
                                onPress={() => handleScanBox(false)}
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
                            label="Model ID / Box # (e.g., MGT00542, PR640098)"
                            value={modelId}
                            onChangeText={setModelId}
                            style={styles.input}
                            mode="outlined"
                            autoCapitalize="characters"
                        />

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

                        <OutlinedSelectField
                            label="Condition"
                            value={condition}
                            onPress={() => setConditionPickerVisible(true)}
                        />

                        <TextInput
                            label="Notes (Livery, Chase, Store, Price...)"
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
                        icon={savingMode === 'save' ? undefined : 'check'}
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

            {/* Interactive Auto-Crop Confirmation Modal */}
            <AutoCropConfirmModal
                visible={!!autoCropSession}
                imageUri={autoCropSession?.uprightImageUri || ''}
                imageWidth={autoCropSession?.imageWidth || 1}
                imageHeight={autoCropSession?.imageHeight || 1}
                initialRect={
                    autoCropSession?.suggestedRect || { x: 0.08, y: 0.12, width: 0.84, height: 0.76 }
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
                        </ScrollView>
                    </Dialog.Content>
                    <Dialog.Actions>
                        <Button onPress={() => setOcrDialogVisible(false)}>Cancel</Button>
                        <Button mode="contained" onPress={confirmOCR}>
                            Apply Details
                        </Button>
                    </Dialog.Actions>
                </Dialog>

                {/* Scale Picker Dialog */}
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

                {/* Condition Picker Dialog */}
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

                {/* Year Picker Dialog */}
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
    scannedPreviewWrapper: {
        height: 170,
        width: '100%',
        borderRadius: 10,
        overflow: 'hidden',
        marginBottom: 10,
    },
    scannedPreview: {
        width: '100%',
        height: '100%',
        resizeMode: 'cover',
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
