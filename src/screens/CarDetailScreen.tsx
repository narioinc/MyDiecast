import React, { useState } from 'react';
import {
    View,
    StyleSheet,
    ScrollView,
    Image,
    TouchableOpacity,
    Alert,
    FlatList,
    Dimensions,
} from 'react-native';
import {
    Text,
    Appbar,
    useTheme,
    Surface,
    List,
    Divider,
    Chip,
    IconButton,
} from 'react-native-paper';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useCollection } from '../context/CollectionContext';
import ImagePreviewModal from '../components/ImagePreviewModal';
import SunsetAppHeader from '../components/SunsetAppHeader';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const GALLERY_WIDTH = SCREEN_WIDTH - 32;

const CarDetailScreen = () => {
    const theme = useTheme();
    const navigation = useNavigation<any>();
    const route = useRoute<any>();
    const { cars, removeCar, updateCar } = useCollection();
    const [previewIndex, setPreviewIndex] = useState<number | null>(null);
    const [activePhotoIdx, setActivePhotoIdx] = useState(0);

    const { carId } = route.params || {};
    const car = cars.find(c => c.id === carId);

    if (!car) {
        return (
            <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
                <Appbar.Header>
                    <Appbar.BackAction onPress={() => navigation.goBack()} />
                    <Appbar.Content title="Car Not Found" />
                </Appbar.Header>
                <View style={styles.center}>
                    <Text variant="bodyLarge">Car not found</Text>
                </View>
            </View>
        );
    }

    const photos = car.images?.length ? car.images : car.imageUrl ? [car.imageUrl] : [];
    const headerTitle =
        car.carMake && car.carMake !== 'Unknown Make'
            ? `${car.carMake} ${car.model}`
            : car.model;

    const handleDelete = () => {
        Alert.alert(
            'Delete Car',
            `Permanently remove "${headerTitle}" from your collection?`,
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Delete',
                    style: 'destructive',
                    onPress: async () => {
                        await removeCar(car.id);
                        navigation.goBack();
                    },
                },
            ]
        );
    };

    const handleClone = () => {
        navigation.navigate('AddCar', {
            prefill: {
                modelMaker: car.modelMaker === 'Unknown Maker' ? '' : car.modelMaker,
                carMake: car.carMake === 'Unknown Make' ? '' : car.carMake,
                model: car.model,
                scale: car.scale,
                year: car.year || '',
                condition: car.condition,
                storageLocation: car.storageLocation || '',
                tags: car.tags || [],
            },
        });
    };

    const adjustQuantity = (delta: number) => {
        const nextQty = Math.max(1, (car.quantity ?? 1) + delta);
        if (nextQty !== car.quantity) {
            updateCar({ ...car, quantity: nextQty });
        }
    };

    return (
        <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
            <SunsetAppHeader
                title={headerTitle}
                onBack={() => navigation.goBack()}
                rightActions={
                    <>
                        <Appbar.Action
                            icon="content-copy"
                            color="#FFFFFF"
                            onPress={handleClone}
                        />
                        <Appbar.Action
                            icon="pencil"
                            color="#FFFFFF"
                            onPress={() =>
                                navigation.navigate('AddCar', { editCarId: car.id })
                            }
                        />
                        <Appbar.Action
                            icon="delete-outline"
                            color="#FFDAD6"
                            onPress={handleDelete}
                        />
                    </>
                }
            />

            <ScrollView contentContainerStyle={styles.scrollContent}>
                {photos.length > 0 ? (
                    <View style={styles.galleryContainer}>
                        <FlatList
                            data={photos}
                            horizontal
                            pagingEnabled
                            showsHorizontalScrollIndicator={false}
                            keyExtractor={(item, idx) => `${item}-${idx}`}
                            onMomentumScrollEnd={e => {
                                const idx = Math.round(
                                    e.nativeEvent.contentOffset.x / GALLERY_WIDTH
                                );
                                setActivePhotoIdx(idx);
                            }}
                            renderItem={({ item, index }) => (
                                <TouchableOpacity
                                    activeOpacity={0.9}
                                    onPress={() => setPreviewIndex(index)}
                                    style={styles.heroImageContainer}
                                >
                                    <Image source={{ uri: item }} style={styles.heroImage} />
                                </TouchableOpacity>
                            )}
                        />
                        {photos.length > 1 ? (
                            <View style={styles.photoCounter}>
                                <Text style={styles.photoCounterText}>
                                    {activePhotoIdx + 1} / {photos.length}
                                </Text>
                            </View>
                        ) : null}
                    </View>
                ) : null}

                {car.tags && car.tags.length > 0 ? (
                    <View style={styles.tagsRow}>
                        {car.tags.map(tag => (
                            <Chip key={tag} compact icon="tag" style={styles.tagChip}>
                                {tag}
                            </Chip>
                        ))}
                    </View>
                ) : null}

                <Surface style={styles.surface} elevation={1}>
                    <List.Item
                        title="Model Maker"
                        description={car.modelMaker || car.brand}
                        left={props => <List.Icon {...props} icon="factory" />}
                    />
                    <Divider />
                    <List.Item
                        title="Car Manufacturer"
                        description={car.carMake || 'Unknown Make'}
                        left={props => <List.Icon {...props} icon="shield-car" />}
                    />
                    <Divider />
                    <List.Item
                        title="Car Name / Model"
                        description={car.model}
                        left={props => <List.Icon {...props} icon="car-sports" />}
                    />
                    <Divider />
                    {car.modelId ? (
                        <>
                            <List.Item
                                title="Model ID / Box SKU"
                                description={car.modelId}
                                left={props => <List.Icon {...props} icon="identifier" />}
                            />
                            <Divider />
                        </>
                    ) : null}
                    {car.barcode ? (
                        <>
                            <List.Item
                                title="Barcode (UPC/EAN)"
                                description={car.barcode}
                                left={props => <List.Icon {...props} icon="barcode" />}
                            />
                            <Divider />
                        </>
                    ) : null}
                    <List.Item
                        title="Scale"
                        description={car.scale}
                        left={props => <List.Icon {...props} icon="ruler" />}
                    />
                    <Divider />
                    {car.year ? (
                        <>
                            <List.Item
                                title="Year"
                                description={car.year}
                                left={props => <List.Icon {...props} icon="calendar" />}
                            />
                            <Divider />
                        </>
                    ) : null}
                    <List.Item
                        title="Condition"
                        description={car.condition}
                        left={props => <List.Icon {...props} icon="shield-check" />}
                    />
                    <Divider />
                    <List.Item
                        title="Quantity Owned"
                        description={`${car.quantity ?? 1} unit${(car.quantity ?? 1) > 1 ? 's' : ''}`}
                        left={props => <List.Icon {...props} icon="counter" />}
                        right={() => (
                            <View style={styles.qtyInline}>
                                <IconButton
                                    icon="minus-circle-outline"
                                    size={22}
                                    onPress={() => adjustQuantity(-1)}
                                />
                                <IconButton
                                    icon="plus-circle-outline"
                                    size={22}
                                    onPress={() => adjustQuantity(1)}
                                />
                            </View>
                        )}
                    />
                    {car.storageLocation ? (
                        <>
                            <Divider />
                            <List.Item
                                title="Storage Location"
                                description={car.storageLocation}
                                left={props => <List.Icon {...props} icon="map-marker-outline" />}
                            />
                        </>
                    ) : null}
                    {car.purchasePrice !== undefined || car.store || car.purchaseDate ? (
                        <>
                            <Divider />
                            <List.Item
                                title="Purchase Info"
                                description={[
                                    car.purchasePrice !== undefined
                                        ? `$${car.purchasePrice.toFixed(2)}`
                                        : null,
                                    car.store || null,
                                    car.purchaseDate || null,
                                ]
                                    .filter(Boolean)
                                    .join(' • ')}
                                left={props => <List.Icon {...props} icon="receipt" />}
                            />
                        </>
                    ) : null}
                    {car.notes ? (
                        <>
                            <Divider />
                            <View style={styles.notesContainer}>
                                <Text variant="titleMedium" style={styles.notesTitle}>
                                    Notes
                                </Text>
                                <Text variant="bodyMedium">{car.notes}</Text>
                            </View>
                        </>
                    ) : null}
                </Surface>
            </ScrollView>

            <ImagePreviewModal
                visible={previewIndex !== null}
                imageUrls={photos}
                initialIndex={previewIndex ?? 0}
                onDismiss={() => setPreviewIndex(null)}
            />
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    center: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    scrollContent: {
        padding: 16,
        paddingBottom: 32,
    },
    galleryContainer: {
        marginBottom: 14,
        borderRadius: 12,
        overflow: 'hidden',
    },
    heroImageContainer: {
        width: GALLERY_WIDTH,
        height: 230,
    },
    heroImage: {
        width: '100%',
        height: '100%',
        resizeMode: 'cover',
    },
    photoCounter: {
        position: 'absolute',
        right: 10,
        bottom: 10,
        backgroundColor: 'rgba(0,0,0,0.65)',
        paddingHorizontal: 10,
        paddingVertical: 3,
        borderRadius: 12,
    },
    photoCounterText: {
        color: '#FFFFFF',
        fontSize: 12,
        fontWeight: 'bold',
    },
    tagsRow: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 6,
        marginBottom: 12,
    },
    tagChip: {
        marginBottom: 2,
    },
    surface: {
        padding: 8,
        borderRadius: 12,
    },
    qtyInline: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    notesContainer: {
        padding: 16,
    },
    notesTitle: {
        marginBottom: 8,
        opacity: 0.7,
    },
});

export default CarDetailScreen;
