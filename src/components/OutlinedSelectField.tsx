import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Icon, Text, useTheme } from 'react-native-paper';

interface OutlinedSelectFieldProps {
    label: string;
    value: string;
    placeholder?: string;
    rightIcon?: string;
    dense?: boolean;
    onPress: () => void;
    testID?: string;
}

const OutlinedSelectField = ({
    label,
    value,
    placeholder = 'Tap to select',
    rightIcon = 'chevron-down',
    dense = false,
    onPress,
    testID,
}: OutlinedSelectFieldProps) => {
    const theme = useTheme();
    const hasValue = value.trim().length > 0;

    return (
        <Pressable
            testID={testID}
            accessibilityRole="button"
            accessibilityLabel={label}
            onPress={onPress}
            android_ripple={{ color: theme.colors.surfaceVariant }}
            style={({ pressed }) => [
                styles.container,
                dense ? styles.containerDense : styles.containerNormal,
                {
                    borderColor: pressed ? theme.colors.primary : theme.colors.outline,
                    backgroundColor: theme.colors.surface,
                    opacity: pressed ? 0.92 : 1,
                },
            ]}
        >
            <View style={styles.textColumn}>
                <Text
                    variant="labelSmall"
                    style={[styles.label, { color: theme.colors.onSurfaceVariant }]}
                    numberOfLines={1}
                >
                    {label}
                </Text>
                <Text
                    variant={dense ? 'bodyMedium' : 'bodyLarge'}
                    style={{
                        color: hasValue
                            ? theme.colors.onSurface
                            : theme.colors.onSurfaceVariant,
                        opacity: hasValue ? 1 : 0.6,
                    }}
                    numberOfLines={1}
                >
                    {hasValue ? value : placeholder}
                </Text>
            </View>
            <Icon source={rightIcon} size={22} color={theme.colors.onSurfaceVariant} />
        </Pressable>
    );
};

const styles = StyleSheet.create({
    container: {
        borderWidth: 1,
        borderRadius: 6,
        paddingHorizontal: 14,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    containerNormal: {
        minHeight: 56,
        paddingVertical: 8,
        marginBottom: 14,
    },
    containerDense: {
        minHeight: 48,
        paddingVertical: 6,
        marginBottom: 10,
    },
    textColumn: {
        flex: 1,
        marginRight: 8,
    },
    label: {
        marginBottom: 2,
    },
});

export default OutlinedSelectField;
