import React from 'react';
import { Modal, StyleSheet, View, TouchableOpacity } from 'react-native';
import ImageViewer from 'react-native-image-zoom-viewer';
import { IconButton, Text } from 'react-native-paper';

interface ImagePreviewModalProps {
    visible: boolean;
    imageUrl?: string;
    imageUrls?: string[];
    initialIndex?: number;
    onDismiss: () => void;
}

const ImagePreviewModal = ({
    visible,
    imageUrl,
    imageUrls,
    initialIndex = 0,
    onDismiss,
}: ImagePreviewModalProps) => {
    const list =
        imageUrls && imageUrls.length > 0
            ? imageUrls
            : imageUrl
            ? [imageUrl]
            : [];

    if (!visible || list.length === 0) return null;

    const images = list.map(url => ({ url }));
    const safeIndex = Math.max(0, Math.min(images.length - 1, initialIndex));

    return (
        <Modal visible={visible} transparent={true} onRequestClose={onDismiss}>
            <ImageViewer
                imageUrls={images}
                index={safeIndex}
                enableSwipeDown={true}
                onSwipeDown={onDismiss}
                renderHeader={() => (
                    <View style={styles.header}>
                        <TouchableOpacity onPress={onDismiss} style={styles.closeButton}>
                            <IconButton
                                icon="close"
                                iconColor="white"
                                size={28}
                                onPress={onDismiss}
                            />
                        </TouchableOpacity>
                    </View>
                )}
                renderIndicator={(currentIndex, allSize) =>
                    allSize && allSize > 1 ? (
                        <View style={styles.indicator}>
                            <Text style={styles.indicatorText}>
                                {currentIndex} / {allSize}
                            </Text>
                        </View>
                    ) : (
                        <View />
                    )
                }
            />
        </Modal>
    );
};

const styles = StyleSheet.create({
    header: {
        position: 'absolute',
        top: 40,
        right: 20,
        zIndex: 9999,
        alignItems: 'flex-end',
    },
    closeButton: {
        backgroundColor: 'rgba(0,0,0,0.55)',
        borderRadius: 20,
    },
    indicator: {
        position: 'absolute',
        top: 48,
        alignSelf: 'center',
        backgroundColor: 'rgba(0,0,0,0.6)',
        paddingHorizontal: 12,
        paddingVertical: 4,
        borderRadius: 12,
        zIndex: 9999,
    },
    indicatorText: {
        color: '#FFFFFF',
        fontWeight: 'bold',
    },
});

export default ImagePreviewModal;
