import React, { ReactNode } from 'react';
import { ImageBackground, StyleSheet, View } from 'react-native';
import { Appbar } from 'react-native-paper';
import { SunsetStripeBar } from './MotorsportAccents';

interface SunsetAppHeaderProps {
    title: string;
    onBack?: () => void;
    backDisabled?: boolean;
    leftAction?: ReactNode;
    rightActions?: ReactNode;
}

/**
 * Branded app header displaying the Sunset Highway mountains backdrop with
 * a subtle dark scrim so white title text and white icons stay crisp and legible.
 */
const SunsetAppHeader = ({
    title,
    onBack,
    backDisabled = false,
    leftAction,
    rightActions,
}: SunsetAppHeaderProps) => {
    return (
        <View style={styles.wrapper}>
            <ImageBackground
                source={require('../../assets/header_sunset_mountains.jpg')}
                resizeMode="cover"
                style={styles.backdrop}
            >
                <View style={styles.scrim}>
                    <Appbar.Header style={styles.transparentHeader}>
                        {leftAction}
                        {onBack ? (
                            <Appbar.BackAction
                                onPress={onBack}
                                disabled={backDisabled}
                                color="#FFFFFF"
                            />
                        ) : null}
                        <Appbar.Content
                            title={title}
                            color="#FFFFFF"
                            titleStyle={styles.titleText}
                        />
                        {rightActions}
                    </Appbar.Header>
                </View>
            </ImageBackground>
            <SunsetStripeBar height={2} />
        </View>
    );
};

const styles = StyleSheet.create({
    wrapper: {
        overflow: 'hidden',
    },
    backdrop: {
        width: '100%',
    },
    scrim: {
        backgroundColor: 'rgba(17, 22, 34, 0.44)',
    },
    transparentHeader: {
        backgroundColor: 'transparent',
        elevation: 0,
    },
    titleText: {
        color: '#FFFFFF',
        fontWeight: 'bold',
        letterSpacing: 0.4,
        textShadowColor: 'rgba(0, 0, 0, 0.45)',
        textShadowOffset: { width: 0, height: 1 },
        textShadowRadius: 3,
    },
});

export default SunsetAppHeader;
