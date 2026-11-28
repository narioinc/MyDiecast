import React, { useState } from 'react';
import { View, StyleSheet, ScrollView, Image, TouchableOpacity, Alert } from 'react-native';
import { Text, Appbar, useTheme, Surface, List, Divider } from 'react-native-paper';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useCollection } from '../context/CollectionContext';
import ImagePreviewModal from '../components/ImagePreviewModal';

const CarDetailScreen = () => {
    const theme = useTheme();
    const navigation = useNavigation<any>();
    const route = useRoute<any>();
    const { cars, removeCar } = useCollection();
    const [previewVisible, setPreviewVisible] = useState(false);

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

    return (
        <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
            <Appbar.Header>
                <Appbar.BackAction onPress={() => navigation.goBack()} />
                <Appbar.Content title={headerTitle} />
                <Appbar.Action
                    icon="pencil"
                    onPress={() => navigation.navigate('AddCar', { editCarId: car.id })}
                />
                <Appbar.Action
                    icon="delete-outline"
                    color={theme.colors.error}
                    onPress={handleDelete}
                />
            </Appbar.Header>

            <ScrollView contentContainerStyle={styles.scrollContent}>
                {car.imageUrl ? (
                    <TouchableOpacity
                        activeOpacity={0.9}
                        onPress={() => setPreviewVisible(true)}
                        style={styles.heroImageContainer}
                    >
                        <Image source={{ uri: car.imageUrl }} style={styles.heroImage} />
                    </TouchableOpacity>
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
                visible={previewVisible}
                imageUrl={car.imageUrl || ''}
                onDismiss={() => setPreviewVisible(false)}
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
    heroImageContainer: {
        width: '100%',
        height: 220,
        borderRadius: 12,
        overflow: 'hidden',
        marginBottom: 16,
    },
    heroImage: {
        width: '100%',
        height: '100%',
        resizeMode: 'cover',
    },
    surface: {
        padding: 8,
        borderRadius: 12,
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
