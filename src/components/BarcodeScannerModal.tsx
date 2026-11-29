import React, { useState, useEffect, useRef } from 'react';
import { Modal, View, StyleSheet, Platform, PermissionsAndroid, Alert } from 'react-native';
import { IconButton, Text, Surface } from 'react-native-paper';
import { Camera, CameraType } from 'react-native-camera-kit';

interface BarcodeScannerModalProps {
    visible: boolean;
    title?: string;
    onClose: () => void;
    onBarcodeScanned: (code: string) => void;
}

const BarcodeScannerModal = ({
    visible,
    title = 'Scan Barcode (UPC / EAN)',
    onClose,
    onBarcodeScanned,
}: BarcodeScannerModalProps) => {
    const [hasPermission, setHasPermission] = useState(Platform.OS === 'ios');
    const [torchOn, setTorchOn] = useState(false);
    const hasScannedRef = useRef(false);

    useEffect(() => {
        if (!visible) {
            hasScannedRef.current = false;
            setTorchOn(false);
            return;
        }

        const ensureCameraPermission = async () => {
            if (Platform.OS !== 'android') {
                setHasPermission(true);
                return;
            }
            try {
                const granted = await PermissionsAndroid.request(
                    PermissionsAndroid.PERMISSIONS.CAMERA,
                    {
                        title: 'Camera Permission',
                        message: 'MyDiecast needs camera access to scan diecast box barcodes.',
                        buttonPositive: 'Allow',
                        buttonNegative: 'Cancel',
                    }
                );
                if (granted === PermissionsAndroid.RESULTS.GRANTED) {
                    setHasPermission(true);
                } else {
                    setHasPermission(false);
                    Alert.alert(
                        'Camera Permission Required',
                        'Please allow camera access in Settings to scan barcodes.'
                    );
                    onClose();
                }
            } catch (err) {
                console.error('Camera permission error:', err);
                onClose();
            }
        };

        ensureCameraPermission();
    }, [visible, onClose]);

    const handleReadCode = (event: { nativeEvent?: { codeStringValue?: string } }) => {
        if (hasScannedRef.current) return;
        const code = event?.nativeEvent?.codeStringValue?.trim();
        if (!code) return;

        hasScannedRef.current = true;
        setTorchOn(false);
        onBarcodeScanned(code);
    };

    if (!visible) return null;

    return (
        <Modal
            visible={visible}
            animationType="slide"
            onRequestClose={onClose}
            statusBarTranslucent
        >
            <View style={styles.root}>
                {hasPermission ? (
                    <Camera
                        style={StyleSheet.absoluteFill}
                        cameraType={CameraType.Back}
                        scanBarcode={true}
                        showFrame={true}
                        barcodeFrameSize={{ width: 290, height: 170 }}
                        frameColor="#FF784E"
                        laserColor="#4DD0E1"
                        torchMode={torchOn ? 'on' : 'off'}
                        focusMode="on"
                        zoomMode="on"
                        scanThrottleDelay={500}
                        allowedBarcodeTypes={[
                            'ean-13',
                            'ean-8',
                            'upc-a',
                            'upc-e',
                            'code-128',
                            'code-39',
                            'qr',
                        ]}
                        onReadCode={handleReadCode}
                    />
                ) : (
                    <View style={styles.permissionFallback}>
                        <Text style={styles.hintText}>Preparing camera...</Text>
                    </View>
                )}

                {/* Top Overlay Bar */}
                <View style={styles.topBar}>
                    <IconButton
                        icon="close"
                        iconColor="#FFFFFF"
                        size={26}
                        onPress={onClose}
                        style={styles.circleBtn}
                    />
                    <Text variant="titleMedium" style={styles.title}>
                        {title}
                    </Text>
                    <IconButton
                        icon={torchOn ? 'flashlight-off' : 'flashlight'}
                        iconColor={torchOn ? '#FFD54F' : '#FFFFFF'}
                        size={24}
                        onPress={() => setTorchOn(prev => !prev)}
                        style={styles.circleBtn}
                    />
                </View>

                {/* Bottom Guide Pill */}
                <View style={styles.bottomWrap} pointerEvents="none">
                    <Surface style={styles.hintPill} elevation={2}>
                        <Text variant="bodyMedium" style={styles.hintText}>
                            Point at the box barcode inside the frame — scans automatically
                        </Text>
                    </Surface>
                </View>
            </View>
        </Modal>
    );
};

const styles = StyleSheet.create({
    root: {
        flex: 1,
        backgroundColor: '#000000',
    },
    permissionFallback: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    topBar: {
        position: 'absolute',
        top: 40,
        left: 12,
        right: 12,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    circleBtn: {
        backgroundColor: 'rgba(0, 0, 0, 0.55)',
    },
    title: {
        color: '#FFFFFF',
        fontWeight: 'bold',
        backgroundColor: 'rgba(0, 0, 0, 0.45)',
        paddingHorizontal: 14,
        paddingVertical: 6,
        borderRadius: 16,
        overflow: 'hidden',
    },
    bottomWrap: {
        position: 'absolute',
        bottom: 48,
        left: 24,
        right: 24,
        alignItems: 'center',
    },
    hintPill: {
        backgroundColor: 'rgba(18, 18, 18, 0.82)',
        paddingHorizontal: 18,
        paddingVertical: 12,
        borderRadius: 24,
    },
    hintText: {
        color: '#FFFFFF',
        textAlign: 'center',
    },
});

export default BarcodeScannerModal;
