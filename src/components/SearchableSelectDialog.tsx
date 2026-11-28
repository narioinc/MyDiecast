import React, { useState, useMemo } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import { Button, Dialog, Divider, List, Portal, TextInput, Text, useTheme } from 'react-native-paper';

interface SearchableSelectDialogProps {
    visible: boolean;
    title: string;
    placeholder?: string;
    options: string[];
    selectedValue: string;
    resolveAlias?: (input: string) => string | null;
    onSelect: (value: string) => void;
    onDismiss: () => void;
}

const SearchableSelectDialog = ({
    visible,
    title,
    placeholder = 'Search or type custom...',
    options,
    selectedValue,
    resolveAlias,
    onSelect,
    onDismiss,
}: SearchableSelectDialogProps) => {
    const theme = useTheme();
    const [query, setQuery] = useState('');

    const canonicalSuggestion = useMemo(() => {
        if (!query.trim() || !resolveAlias) return null;
        return resolveAlias(query.trim());
    }, [query, resolveAlias]);

    const filteredOptions = useMemo(() => {
        const trimmed = query.trim().toLowerCase();
        if (!trimmed) return options;
        const baseMatches = options.filter(opt => opt.toLowerCase().includes(trimmed));
        if (canonicalSuggestion && !baseMatches.includes(canonicalSuggestion)) {
            return [canonicalSuggestion, ...baseMatches];
        }
        return baseMatches;
    }, [options, query, canonicalSuggestion]);

    const handlePick = (val: string) => {
        setQuery('');
        onSelect(val);
        onDismiss();
    };

    const handleDismiss = () => {
        setQuery('');
        onDismiss();
    };

    const trimmedQuery = query.trim();
    const exactExists = options.some(o => o.toLowerCase() === trimmedQuery.toLowerCase());

    return (
        <Portal>
            <Dialog visible={visible} onDismiss={handleDismiss} style={styles.dialog}>
                <Dialog.Title>{title}</Dialog.Title>
                <Dialog.Content style={styles.content}>
                    <TextInput
                        placeholder={placeholder}
                        value={query}
                        onChangeText={setQuery}
                        mode="outlined"
                        dense
                        left={<TextInput.Icon icon="magnify" />}
                        right={query ? <TextInput.Icon icon="close" onPress={() => setQuery('')} /> : null}
                        style={styles.searchInput}
                    />

                    {canonicalSuggestion &&
                        canonicalSuggestion.toLowerCase() !== trimmedQuery.toLowerCase() && (
                            <List.Item
                                title={`Did you mean "${canonicalSuggestion}"?`}
                                description="Matched known brand spelling"
                                left={props => (
                                    <List.Icon {...props} icon="auto-fix" color={theme.colors.primary} />
                                )}
                                onPress={() => handlePick(canonicalSuggestion)}
                                style={styles.suggestionItem}
                            />
                        )}

                    {trimmedQuery.length > 0 && !exactExists && (
                        <>
                            <List.Item
                                title={`Add "${trimmedQuery}"`}
                                description="Save as custom entry"
                                left={props => (
                                    <List.Icon {...props} icon="plus-circle-outline" color={theme.colors.primary} />
                                )}
                                onPress={() => handlePick(trimmedQuery)}
                            />
                            <Divider />
                        </>
                    )}

                    <FlatList
                        data={filteredOptions}
                        keyExtractor={item => item}
                        keyboardShouldPersistTaps="handled"
                        style={styles.list}
                        renderItem={({ item }) => {
                            const isSelected = item === selectedValue;
                            return (
                                <List.Item
                                    title={item}
                                    onPress={() => handlePick(item)}
                                    titleStyle={isSelected ? { color: theme.colors.primary, fontWeight: 'bold' } : undefined}
                                    right={props =>
                                        isSelected ? (
                                            <List.Icon {...props} icon="check" color={theme.colors.primary} />
                                        ) : null
                                    }
                                />
                            );
                        }}
                        ListEmptyComponent={
                            <View style={styles.emptyBox}>
                                <Text variant="bodySmall" style={{ opacity: 0.6 }}>
                                    No preset matches. Tap above to add custom.
                                </Text>
                            </View>
                        }
                    />
                </Dialog.Content>
                <Dialog.Actions>
                    <Button onPress={handleDismiss}>Cancel</Button>
                </Dialog.Actions>
            </Dialog>
        </Portal>
    );
};

const styles = StyleSheet.create({
    dialog: {
        maxHeight: '80%',
    },
    content: {
        paddingBottom: 0,
    },
    searchInput: {
        marginBottom: 8,
    },
    suggestionItem: {
        borderRadius: 8,
        marginBottom: 4,
    },
    list: {
        maxHeight: 280,
    },
    emptyBox: {
        paddingVertical: 16,
        alignItems: 'center',
    },
});

export default SearchableSelectDialog;
