import React from 'react';
import { StyleSheet, View, TouchableOpacity, Image, Alert } from 'react-native';
import { Card, Text, IconButton, useTheme, List } from 'react-native-paper';
import { Car } from '../context/CollectionContext';

interface CarCardProps {
    car: Car;
    onPress: () => void;
    onDelete: () => void;
    onImagePress?: () => void;
    similarityScore?: number;
}

const CarCard = ({ car, onPress, onDelete, onImagePress, similarityScore }: CarCardProps) => {
    const theme = useTheme();

    const displayMake =
        car.carMake && car.carMake !== 'Unknown Make' ? car.carMake : '';
    const displayTitle = displayMake ? `${displayMake} ${car.model}` : car.model;
    const displayMaker =
        car.modelMaker && car.modelMaker !== 'Unknown Maker'
            ? car.modelMaker
            : car.brand || 'Unknown Maker';

    const confirmDelete = () => {
        Alert.alert(
            'Remove Car',
            `Remove "${displayTitle}" (${displayMaker}) from your collection?`,
            [
                { text: 'Cancel', style: 'cancel' },
                { text: 'Remove', style: 'destructive', onPress: onDelete },
            ]
        );
    };

    return (
        <Card style={styles.card} onPress={onPress}>
            <View style={styles.contentRow}>
                <TouchableOpacity
                    onPress={car.imageUrl ? onImagePress : onPress}
                    style={styles.imageContainer}
                >
                    {car.imageUrl ? (
                        <Image source={{ uri: car.imageUrl }} style={styles.thumbnail} />
                    ) : (
                        <View
                            style={[
                                styles.placeholderThumb,
                                { backgroundColor: theme.colors.surfaceVariant },
                            ]}
                        >
                            <List.Icon icon="car-sports" />
                        </View>
                    )}
                </TouchableOpacity>

                <View style={styles.textContainer}>
                    <View style={styles.topRow}>
                        <View style={styles.badgesRow}>
                            <View
                                style={[
                                    styles.makerBadge,
                                    { backgroundColor: theme.colors.primaryContainer },
                                ]}
                            >
                                <Text
                                    variant="labelSmall"
                                    style={{
                                        color: theme.colors.onPrimaryContainer,
                                        fontWeight: 'bold',
                                    }}
                                    numberOfLines={1}
                                >
                                    {displayMaker}
                                </Text>
                            </View>
                            {car.modelId ? (
                                <Text variant="labelSmall" style={styles.skuText} numberOfLines={1}>
                                    #{car.modelId}
                                </Text>
                            ) : null}
                            {typeof similarityScore === 'number' ? (
                                <Text
                                    variant="labelSmall"
                                    style={[styles.matchText, { color: theme.colors.primary }]}
                                >
                                    {Math.round(similarityScore * 100)}% match
                                </Text>
                            ) : null}
                        </View>
                        <IconButton
                            icon="delete-outline"
                            size={20}
                            onPress={confirmDelete}
                            iconColor={theme.colors.error}
                            style={styles.deleteBtn}
                        />
                    </View>

                    <Text variant="titleMedium" style={styles.title} numberOfLines={2}>
                        {displayTitle}
                    </Text>

                    <Text variant="bodySmall" style={styles.metaText}>
                        {car.scale} • {car.condition}
                        {car.year ? ` • ${car.year}` : ''}
                    </Text>

                    {car.notes ? (
                        <Text variant="bodySmall" numberOfLines={1} style={styles.notes}>
                            {car.notes}
                        </Text>
                    ) : null}
                </View>
            </View>
        </Card>
    );
};

const styles = StyleSheet.create({
    card: {
        marginBottom: 12,
        borderRadius: 12,
        overflow: 'hidden',
    },
    contentRow: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 10,
        paddingRight: 6,
    },
    imageContainer: {
        width: 84,
        height: 84,
        marginLeft: 12,
        marginRight: 12,
        borderRadius: 10,
        overflow: 'hidden',
    },
    thumbnail: {
        width: '100%',
        height: '100%',
    },
    placeholderThumb: {
        width: '100%',
        height: '100%',
        justifyContent: 'center',
        alignItems: 'center',
    },
    textContainer: {
        flex: 1,
    },
    topRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    badgesRow: {
        flexDirection: 'row',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: 6,
        flex: 1,
    },
    makerBadge: {
        paddingHorizontal: 8,
        paddingVertical: 2,
        borderRadius: 6,
    },
    skuText: {
        opacity: 0.65,
    },
    matchText: {
        fontWeight: 'bold',
    },
    deleteBtn: {
        margin: 0,
    },
    title: {
        fontWeight: 'bold',
        marginTop: 2,
    },
    metaText: {
        opacity: 0.7,
        marginTop: 2,
    },
    notes: {
        marginTop: 3,
        opacity: 0.6,
        fontStyle: 'italic',
    },
});

export default CarCard;
