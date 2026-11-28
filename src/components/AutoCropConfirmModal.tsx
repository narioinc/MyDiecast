import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
    Modal,
    View,
    StyleSheet,
    Image,
    PanResponder,
    LayoutChangeEvent,
} from 'react-native';
import { Button, Text, IconButton, useTheme } from 'react-native-paper';
import { NormalizedCropRect } from '../utils/boxAutoCrop';

interface AutoCropConfirmModalProps {
    visible: boolean;
    imageUri: string;
    imageWidth: number;
    imageHeight: number;
    initialRect: NormalizedCropRect;
    isProcessing?: boolean;
    onCancel: () => void;
    onConfirm: (finalRect: NormalizedCropRect) => void;
}

const MIN_BOX_FRAC = 0.15;

const clamp = (val: number, min: number, max: number) => Math.max(min, Math.min(max, val));

const AutoCropConfirmModal = ({
    visible,
    imageUri,
    imageWidth,
    imageHeight,
    initialRect,
    isProcessing = false,
    onCancel,
    onConfirm,
}: AutoCropConfirmModalProps) => {
    const theme = useTheme();
    const [rect, setRect] = useState<NormalizedCropRect>(initialRect);
    const [stageSize, setStageSize] = useState({ width: 0, height: 0 });

    const rectRef = useRef<NormalizedCropRect>(initialRect);
    rectRef.current = rect;

    useEffect(() => {
        if (visible) {
            setRect(initialRect);
        }
    }, [visible, initialRect]);

    // Compute exact displayed letterboxed image dimensions inside stage
    const displayFrame = useMemo(() => {
        if (stageSize.width <= 0 || stageSize.height <= 0 || imageWidth <= 0 || imageHeight <= 0) {
            return { left: 0, top: 0, width: 1, height: 1 };
        }
        const imgAspect = imageWidth / imageHeight;
        const stageAspect = stageSize.width / stageSize.height;

        let dispW: number;
        let dispH: number;
        if (imgAspect > stageAspect) {
            dispW = stageSize.width;
            dispH = stageSize.width / imgAspect;
        } else {
            dispH = stageSize.height;
            dispW = stageSize.height * imgAspect;
        }
        return {
            left: (stageSize.width - dispW) / 2,
            top: (stageSize.height - dispH) / 2,
            width: dispW,
            height: dispH,
        };
    }, [stageSize, imageWidth, imageHeight]);

    const displayFrameRef = useRef(displayFrame);
    displayFrameRef.current = displayFrame;

    const createHandleResponder = (
        mode: 'move' | 'tl' | 'tr' | 'bl' | 'br'
    ) => {
        let startRect: NormalizedCropRect = rectRef.current;
        return PanResponder.create({
            onStartShouldSetPanResponder: () => true,
            onMoveShouldSetPanResponder: () => true,
            onPanResponderGrant: () => {
                startRect = { ...rectRef.current };
            },
            onPanResponderMove: (_, gestureState) => {
                const df = displayFrameRef.current;
                if (df.width <= 1 || df.height <= 1) return;
                const dx = gestureState.dx / df.width;
                const dy = gestureState.dy / df.height;

                if (mode === 'move') {
                    const nx = clamp(startRect.x + dx, 0, 1 - startRect.width);
                    const ny = clamp(startRect.y + dy, 0, 1 - startRect.height);
                    setRect({
                        x: nx,
                        y: ny,
                        width: startRect.width,
                        height: startRect.height,
                    });
                    return;
                }

                let x0 = startRect.x;
                let y0 = startRect.y;
                let x1 = startRect.x + startRect.width;
                let y1 = startRect.y + startRect.height;

                if (mode === 'tl') {
                    x0 = clamp(x0 + dx, 0, x1 - MIN_BOX_FRAC);
                    y0 = clamp(y0 + dy, 0, y1 - MIN_BOX_FRAC);
                } else if (mode === 'tr') {
                    x1 = clamp(x1 + dx, x0 + MIN_BOX_FRAC, 1);
                    y0 = clamp(y0 + dy, 0, y1 - MIN_BOX_FRAC);
                } else if (mode === 'bl') {
                    x0 = clamp(x0 + dx, 0, x1 - MIN_BOX_FRAC);
                    y1 = clamp(y1 + dy, y0 + MIN_BOX_FRAC, 1);
                } else if (mode === 'br') {
                    x1 = clamp(x1 + dx, x0 + MIN_BOX_FRAC, 1);
                    y1 = clamp(y1 + dy, y0 + MIN_BOX_FRAC, 1);
                }

                setRect({
                    x: x0,
                    y: y0,
                    width: x1 - x0,
                    height: y1 - y0,
                });
            },
        });
    };

    const moveResponder = useMemo(() => createHandleResponder('move'), []);
    const tlResponder = useMemo(() => createHandleResponder('tl'), []);
    const trResponder = useMemo(() => createHandleResponder('tr'), []);
    const blResponder = useMemo(() => createHandleResponder('bl'), []);
    const brResponder = useMemo(() => createHandleResponder('br'), []);

    const handleStageLayout = (e: LayoutChangeEvent) => {
        const { width, height } = e.nativeEvent.layout;
        setStageSize({ width, height });
    };

    if (!visible) return null;

    const cropLeft = displayFrame.left + rect.x * displayFrame.width;
    const cropTop = displayFrame.top + rect.y * displayFrame.height;
    const cropWidth = rect.width * displayFrame.width;
    const cropHeight = rect.height * displayFrame.height;

    return (
        <Modal visible={visible} animationType="fade" onRequestClose={onCancel}>
            <View style={styles.root}>
                {/* Top Toolbar */}
                <View style={styles.topBar}>
                    <IconButton icon="close" iconColor="#FFFFFF" onPress={onCancel} disabled={isProcessing} />
                    <View style={styles.titleWrap}>
                        <Text variant="titleMedium" style={styles.toolbarTitle}>
                            Confirm Auto-Crop
                        </Text>
                        <Text variant="labelSmall" style={styles.toolbarSubtitle}>
                            Drag corners to adjust box area
                        </Text>
                    </View>
                    <Button
                        compact
                        textColor="#BB86FC"
                        onPress={() => setRect(initialRect)}
                        disabled={isProcessing}
                    >
                        Auto
                    </Button>
                    <Button
                        compact
                        textColor="#FFFFFF"
                        onPress={() => setRect({ x: 0, y: 0, width: 1, height: 1 })}
                        disabled={isProcessing}
                    >
                        Full
                    </Button>
                </View>

                {/* Interactive Image & Crop Stage */}
                <View style={styles.stage} onLayout={handleStageLayout}>
                    {imageUri ? (
                        <Image
                            source={{ uri: imageUri }}
                            style={{
                                position: 'absolute',
                                left: displayFrame.left,
                                top: displayFrame.top,
                                width: displayFrame.width,
                                height: displayFrame.height,
                            }}
                            resizeMode="stretch"
                        />
                    ) : null}

                    {/* Dimmed exterior masks */}
                    <View
                        pointerEvents="none"
                        style={[
                            styles.dimOverlay,
                            {
                                left: displayFrame.left,
                                top: displayFrame.top,
                                width: displayFrame.width,
                                height: Math.max(0, cropTop - displayFrame.top),
                            },
                        ]}
                    />
                    <View
                        pointerEvents="none"
                        style={[
                            styles.dimOverlay,
                            {
                                left: displayFrame.left,
                                top: cropTop + cropHeight,
                                width: displayFrame.width,
                                height: Math.max(
                                    0,
                                    displayFrame.top + displayFrame.height - (cropTop + cropHeight)
                                ),
                            },
                        ]}
                    />
                    <View
                        pointerEvents="none"
                        style={[
                            styles.dimOverlay,
                            {
                                left: displayFrame.left,
                                top: cropTop,
                                width: Math.max(0, cropLeft - displayFrame.left),
                                height: cropHeight,
                            },
                        ]}
                    />
                    <View
                        pointerEvents="none"
                        style={[
                            styles.dimOverlay,
                            {
                                left: cropLeft + cropWidth,
                                top: cropTop,
                                width: Math.max(
                                    0,
                                    displayFrame.left + displayFrame.width - (cropLeft + cropWidth)
                                ),
                                height: cropHeight,
                            },
                        ]}
                    />

                    {/* Crop Frame + 3x3 Rule-of-Thirds Grid (drag inside to pan) */}
                    <View
                        {...moveResponder.panHandlers}
                        style={[
                            styles.cropBox,
                            {
                                left: cropLeft,
                                top: cropTop,
                                width: cropWidth,
                                height: cropHeight,
                                borderColor: theme.colors.primary,
                            },
                        ]}
                    >
                        <View pointerEvents="none" style={[styles.gridLineV, { left: '33.33%' }]} />
                        <View pointerEvents="none" style={[styles.gridLineV, { left: '66.66%' }]} />
                        <View pointerEvents="none" style={[styles.gridLineH, { top: '33.33%' }]} />
                        <View pointerEvents="none" style={[styles.gridLineH, { top: '66.66%' }]} />
                    </View>

                    {/* 4 Draggable Corner Handles */}
                    <View
                        {...tlResponder.panHandlers}
                        testID="crop-handle-tl"
                        style={[styles.handleHitBox, { left: cropLeft - 20, top: cropTop - 20 }]}
                    >
                        <View style={[styles.cornerTL, { borderColor: '#FFFFFF' }]} />
                    </View>
                    <View
                        {...trResponder.panHandlers}
                        testID="crop-handle-tr"
                        style={[
                            styles.handleHitBox,
                            { left: cropLeft + cropWidth - 20, top: cropTop - 20 },
                        ]}
                    >
                        <View style={[styles.cornerTR, { borderColor: '#FFFFFF' }]} />
                    </View>
                    <View
                        {...blResponder.panHandlers}
                        testID="crop-handle-bl"
                        style={[
                            styles.handleHitBox,
                            { left: cropLeft - 20, top: cropTop + cropHeight - 20 },
                        ]}
                    >
                        <View style={[styles.cornerBL, { borderColor: '#FFFFFF' }]} />
                    </View>
                    <View
                        {...brResponder.panHandlers}
                        testID="crop-handle-br"
                        style={[
                            styles.handleHitBox,
                            {
                                left: cropLeft + cropWidth - 20,
                                top: cropTop + cropHeight - 20,
                            },
                        ]}
                    >
                        <View style={[styles.cornerBR, { borderColor: '#FFFFFF' }]} />
                    </View>
                </View>

                {/* Bottom Confirmation Bar */}
                <View style={styles.bottomBar}>
                    <Button
                        mode="outlined"
                        textColor="#FFFFFF"
                        style={styles.cancelBtn}
                        onPress={onCancel}
                        disabled={isProcessing}
                    >
                        Cancel
                    </Button>
                    <Button
                        mode="contained"
                        icon={isProcessing ? undefined : 'check'}
                        loading={isProcessing}
                        style={styles.confirmBtn}
                        onPress={() => !isProcessing && onConfirm(rect)}
                    >
                        {isProcessing ? 'Cropping...' : 'Confirm Crop'}
                    </Button>
                </View>
            </View>
        </Modal>
    );
};

const styles = StyleSheet.create({
    root: {
        flex: 1,
        backgroundColor: '#0E0E0E',
    },
    topBar: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingTop: 12,
        paddingHorizontal: 6,
        paddingBottom: 8,
        backgroundColor: '#181818',
    },
    titleWrap: {
        flex: 1,
    },
    toolbarTitle: {
        color: '#FFFFFF',
        fontWeight: 'bold',
    },
    toolbarSubtitle: {
        color: '#BBBBBB',
    },
    stage: {
        flex: 1,
        margin: 12,
        overflow: 'hidden',
    },
    dimOverlay: {
        position: 'absolute',
        backgroundColor: 'rgba(0, 0, 0, 0.58)',
    },
    cropBox: {
        position: 'absolute',
        borderWidth: 2,
    },
    gridLineV: {
        position: 'absolute',
        top: 0,
        bottom: 0,
        width: 1,
        backgroundColor: 'rgba(255, 255, 255, 0.35)',
    },
    gridLineH: {
        position: 'absolute',
        left: 0,
        right: 0,
        height: 1,
        backgroundColor: 'rgba(255, 255, 255, 0.35)',
    },
    handleHitBox: {
        position: 'absolute',
        width: 40,
        height: 40,
        justifyContent: 'center',
        alignItems: 'center',
    },
    cornerTL: {
        width: 20,
        height: 20,
        borderTopWidth: 4,
        borderLeftWidth: 4,
    },
    cornerTR: {
        width: 20,
        height: 20,
        borderTopWidth: 4,
        borderRightWidth: 4,
    },
    cornerBL: {
        width: 20,
        height: 20,
        borderBottomWidth: 4,
        borderLeftWidth: 4,
    },
    cornerBR: {
        width: 20,
        height: 20,
        borderBottomWidth: 4,
        borderRightWidth: 4,
    },
    bottomBar: {
        flexDirection: 'row',
        padding: 16,
        gap: 12,
        backgroundColor: '#181818',
    },
    cancelBtn: {
        flex: 1,
        borderColor: 'rgba(255,255,255,0.4)',
        borderRadius: 8,
    },
    confirmBtn: {
        flex: 1.4,
        borderRadius: 8,
    },
});

export default AutoCropConfirmModal;
